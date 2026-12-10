import { User } from "../../models/user.model.js";
import mongoose from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { NotificationService } from "../notification/notification.service.js";
import cloudinary from "../../config/cloudinary.js";
import { FRIEND_REQUEST_RESEND_COOLDOWN_MS } from "../../constants/user.constants.js";
import { BattleReport } from "../../models/battleReport.model.js";
import { relationFrom, resolveFriendStatus, uniqueFriendIds } from "./friendship.utils.js";
import { AppLogger } from "../../utils/logger.js";
import { attachBadgesToUser, attachBadgesToUsers } from "../../utils/enrichBadges.js";
import { getUsersBadgeMap } from "../profile/badges/badge.redis.js";
import { CacheService } from "../../services/cache.service.js";
import { CACHE_KEYS, CACHE_TTL } from "../../constants/cache.constants.js";

const safeDel = async (k) => { try { await CacheService.del(k); } catch { } };

const relation = (user, otherId) => relationFrom(user?.friends, otherId);

const replaceFriendRelation = async (ownerId, otherId, requestedBy, status, updatedAt, session) => {
    const ownerObjectId = new mongoose.Types.ObjectId(ownerId);
    const otherObjectId = new mongoose.Types.ObjectId(otherId);
    const requesterObjectId = new mongoose.Types.ObjectId(requestedBy);
    const otherIdString = String(otherObjectId);
    return User.updateOne(
        { _id: ownerObjectId },
        [{
            $set: {
                friends: {
                    $concatArrays: [
                        {
                            $filter: {
                                input: { $ifNull: ["$friends", []] },
                                as: "friend",
                                cond: {
                                    $ne: [
                                        {
                                            $convert: {
                                                input: "$$friend.user",
                                                to: "string",
                                                onError: "",
                                                onNull: ""
                                            }
                                        },
                                        otherIdString
                                    ]
                                }
                            }
                        },
                        [{ user: otherObjectId, status, requestedBy: requesterObjectId, updatedAt }]
                    ]
                }
            }
        }],
        { updatePipeline: true, session }
    );
};

const removeFriendRelation = async (ownerId, otherId, session) => {
    const ownerObjectId = new mongoose.Types.ObjectId(ownerId);
    const otherIdString = String(new mongoose.Types.ObjectId(otherId));
    return User.updateOne(
        { _id: ownerObjectId },
        [{
            $set: {
                friends: {
                    $filter: {
                        input: { $ifNull: ["$friends", []] },
                        as: "friend",
                        cond: {
                            $ne: [
                                {
                                    $convert: {
                                        input: "$$friend.user",
                                        to: "string",
                                        onError: "",
                                        onNull: ""
                                    }
                                },
                                otherIdString
                            ]
                        }
                    }
                }
            }
        }],
        { updatePipeline: true, session }
    );
};

const ensureUser = async (id) => {
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "User id is invalid.");
    const user = await User.findById(id).select("_id username usernameChangedAt email avatar avatarDisplay badgeAuraEnabled profile friends");
    if (!user) throw new ApiError(404, "User not found.");
    return user;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const validProfile = ({ institution, bio, gender, education_level, education_year, education_stream, avatarDisplay }, currentLevel = "HSC") => {
    if (education_level !== undefined && !["SSC", "HSC", "SCHOOL"].includes(education_level)) throw new ApiError(400, "Invalid education level.");
    if (education_stream !== undefined && !["SCIENCE", "ARTS", "COMMERCE"].includes(education_stream)) throw new ApiError(400, "Invalid education stream.");
    if (avatarDisplay !== undefined && !["profile", "badge"].includes(avatarDisplay)) throw new ApiError(400, "Invalid avatar display preference.");
    const year = education_year === undefined ? undefined : Number(education_year);
    const max = (education_level || currentLevel) === "SCHOOL" ? 8 : 2;
    if (year !== undefined && (!Number.isInteger(year) || year < 1 || year > max)) throw new ApiError(400, "Invalid education year.");
    return Object.fromEntries(Object.entries({ institution, bio, gender, education_level, education_year: year, education_stream, avatarDisplay })
        .filter(([, value]) => value !== undefined));
};

export const UserService = {
    async profile(userId) {
        return CacheService.cachedReadThrough(
            CACHE_KEYS.USER_PROFILE(userId),
            CACHE_TTL.USER_PROFILE,
            async () => {
                if (!mongoose.isValidObjectId(userId)) throw new ApiError(400, "User id is invalid.");
                const user = await User.findById(userId)
                    .select("_id username usernameChangedAt email avatar avatarDisplay badgeAuraEnabled profile role tier academicLevel completedChaptersCount")
                    .lean();
                if (!user) throw new ApiError(404, "User not found.");
                const [badgeMap, report] = await Promise.all([
                    getUsersBadgeMap([userId]),
                    BattleReport.findOne({ user_id: userId })
                        .select("battle_points battle_count performance streak")
                        .lean()
                ]);
                const answeredQuestions = Number(report?.performance?.answered_questions || 0);
                const correctAnswers = Number(report?.performance?.correct_answers || 0);
                return attachBadgesToUser({
                    ...user,
                    stats: {
                        battle_points: Number(report?.battle_points || 0),
                        battle_count: report?.battle_count || {},
                        performance: {
                            answered_questions: answeredQuestions,
                            correct_answers: correctAnswers,
                            wrong_answers: Number(report?.performance?.wrong_answers || 0),
                            accuracy: answeredQuestions
                                ? Math.round((correctAnswers / answeredQuestions) * 10000) / 100
                                : 0
                        },
                        streak: report?.streak || {}
                    }
                }, badgeMap);
            }
        );
    },
    async publicProfile(userId, viewerId = null) {
        if (!mongoose.isValidObjectId(userId)) throw new ApiError(400, "User id is invalid.");
        const user = await User.findOne({ _id: userId, status: "ACTIVE" })
            .select("_id username avatar avatarDisplay badgeAuraEnabled profile createdAt friends academicLevel completedChaptersCount")
            .lean();
        if (!user) throw new ApiError(404, "User not found.");
        const { friends: targetFriends = [], ...publicUser } = user;
        const report = await BattleReport.findOne({ user_id: userId })
            .select("battle_points battle_count performance streak")
            .lean();
        let friendshipStatus = "self";
        let friendStatus = "none";
        let requestSentAt = null;
        if (viewerId && String(viewerId) !== String(userId)) {
            if (!mongoose.isValidObjectId(viewerId)) throw new ApiError(400, "User id is invalid.");
            const viewerDoc = await User.findOne(
                { _id: viewerId, "friends.user": userId },
                { "friends.$": 1 }
            ).lean();
            const viewerEntry = viewerDoc?.friends?.[0] || null;
            const targetEntry = relationFrom(targetFriends, viewerId);
            ({ friendStatus, friendshipStatus, requestSentAt } = resolveFriendStatus(
                viewerEntry,
                targetEntry,
                viewerId,
                userId
            ));
        }
        const finalUser = {
            ...publicUser,
            friendshipStatus,
            friendStatus,
            requestSentAt,
            ...(report ? {
                stats: {
                    streak: Number(report.streak?.currentStreak || 0),
                    points: Number(report.battle_points || 0),
                    total_battles: Number(report.battle_count?.total || 0),
                    wins: Number(report.battle_count?.win || 0),
                    losses: Number(report.battle_count?.losses || 0),
                    accuracy: Number(report.performance?.accuracy || 0)
                }
            } : {})
        };
        const badgeMap = await getUsersBadgeMap([userId]);
        return attachBadgesToUser(finalUser, badgeMap);
    },
    async friends(userId) {
        const user = await ensureUser(userId);
        const ids = uniqueFriendIds(user.friends).filter((id) => mongoose.isValidObjectId(id));
        const profiles = await User.find({ _id: { $in: ids }, status: "ACTIVE" })
            .select("_id username avatar avatarDisplay badgeAuraEnabled profile academicLevel completedChaptersCount")
            .lean();
        const byId = new Map(profiles.map((item) => [String(item._id), item]));
        const reverseRelations = await User.find(
            { _id: { $in: ids }, "friends.user": userId },
            { _id: 1, "friends.$": 1 }
        ).lean();
        const reverseMap = new Map(reverseRelations.map(r => [String(r._id), r.friends?.[0] || null]));
        const friendsList = ids.filter((id) => byId.has(id)).map((otherId) => {
            const item = relation(user, otherId);
            const profile = byId.get(otherId) || null;
            const otherEntry = reverseMap.get(otherId) || null;
            const status = resolveFriendStatus(item, otherEntry, userId, otherId);
            return {
                ...item.toObject(),
                _id: otherId,
                user: otherId,
                academicLevel: profile?.academicLevel || "ROOKIE",
                completedChaptersCount: profile?.completedChaptersCount || 0,
                avatarDisplay: profile?.avatarDisplay || "profile",
                badgeAuraEnabled: profile?.badgeAuraEnabled !== false,
                status: status.relationStatus === "accepted"
                    ? "accepted"
                    : status.relationStatus === "requested"
                        ? "requested"
                        : status.relationStatus === "rejected"
                            ? "rejected"
                            : item.status,
                requestedBy: status.friendshipStatus === "pending_out"
                    ? userId
                    : status.friendshipStatus === "pending_in"
                        ? otherId
                        : item.requestedBy,
                updatedAt: status.requestSentAt || item.updatedAt,
                profile: profile
                    ? {
                        _id: profile._id,
                        username: profile.username,
                        avatar: profile.avatar,
                        avatarDisplay: profile.avatarDisplay || "profile",
                        badgeAuraEnabled: profile.badgeAuraEnabled !== false,
                        academicLevel: profile.academicLevel || "ROOKIE",
                        completedChaptersCount: profile.completedChaptersCount || 0,
                        profile: profile.profile
                    }
                    : null
            };
        });
        return attachBadgesToUsers(friendsList);
    },
    async search(userId, username) {
        if (!mongoose.isValidObjectId(userId)) throw new ApiError(400, "User id is invalid.");
        if (typeof username !== "string" || !username.trim()) {
            throw new ApiError(400, "Username search text is required.");
        }
        const search = username.trim().toLowerCase();
        if (search.length > 50) throw new ApiError(400, "Username search text is too long.");
        const users = await User.find({
            _id: { $ne: userId },
            status: "ACTIVE",
            username: { $regex: `^${escapeRegex(search)}` }
        })
            .select("_id username avatar avatarDisplay badgeAuraEnabled profile academicLevel completedChaptersCount")
            .sort({ username: 1 })
            .limit(20)
            .lean();
        if (users.length === 0) return [];
        const searchedIds = users.map(u => u._id);
        const objectIdUserId = new mongoose.Types.ObjectId(userId);
        const viewerRelations = await User.aggregate([
            { $match: { _id: objectIdUserId } },
            {
                $project: {
                    friends: {
                        $filter: {
                            input: { $ifNull: ["$friends", []] },
                            as: "f",
                            cond: { $in: ["$$f.user", searchedIds] }
                        }
                    }
                }
            }
        ]);
        const viewerFriendsFiltered = viewerRelations[0]?.friends || [];
        const reverseRelations = await User.find(
            { _id: { $in: searchedIds }, "friends.user": userId },
            { _id: 1, "friends.$": 1 }
        ).lean();
        const reverseMap = new Map(
            reverseRelations.map(r => [String(r._id), r.friends?.[0] || null])
        );
        const searchResults = users.map((user) => {
            const viewerEntry = relationFrom(viewerFriendsFiltered, user._id);
            const targetEntry = reverseMap.get(String(user._id)) || null;
            const status = resolveFriendStatus(viewerEntry, targetEntry, userId, user._id);
            return {
                ...user,
                friendStatus: status.friendStatus,
                friendshipStatus: status.friendshipStatus,
                requestSentAt: status.requestSentAt
            };
        });
        return attachBadgesToUsers(searchResults);
    },
    async updateProfile(userId, input, avatar) {
        const user = await ensureUser(userId);
        const updates = validProfile(input, user.profile?.education_level);
        if (input.username !== undefined) {
            const username = String(input.username).trim();
            if (username.length < 3 || username.length > 50) throw new ApiError(400, "Username must contain between 3 and 50 characters.");
            const normalizedUsername = username.toLowerCase();
            const currentUsername = String(user.username || "").toLowerCase();
            if (normalizedUsername !== currentUsername) {
                if (user.usernameChangedAt) {
                    const nextChangeAt = new Date(user.usernameChangedAt);
                    nextChangeAt.setMonth(nextChangeAt.getMonth() + 1);
                    if (nextChangeAt > new Date()) {
                        throw new ApiError(429, "ইউজারনেম মাসে একবার পরিবর্তন করা যায়।");
                    }
                }
                const usernameTaken = await User.exists({ username: normalizedUsername, _id: { $ne: userId } });
                if (usernameTaken) throw new ApiError(409, "এই ইউজারনেমটি ইতোমধ্যে ব্যবহার করা হয়েছে।");
                user.set("username", normalizedUsername);
                user.set("usernameChangedAt", new Date());
            }
        }
        if (input.education_level && input.education_level !== user.profile?.education_level && input.education_year === undefined) {
            updates.education_year = 1;
        }
        const previousAvatar = avatar ? user.avatar?.publicId : null;
        if (avatar) user.set("avatar", avatar);
        for (const [key, value] of Object.entries(updates)) {
            if (key === "avatarDisplay") {
                user.set(key, value);
                user.set("badgeAuraEnabled", value === "badge");
            }
            else user.set(`profile.${key}`, value);
        }
        try {
            await user.save();
        } catch (error) {
            if (error?.code === 11000 && error?.keyPattern?.username) {
                throw new ApiError(409, "এই ইউজারনেমটি ইতোমধ্যে ব্যবহার করা হয়েছে।");
            }
            throw error;
        }
        if (previousAvatar) await cloudinary.uploader.destroy(previousAvatar, { resource_type: "image" });

        // 🚀 INVALIDATION
        await safeDel(CACHE_KEYS.USER_PROFILE(userId));
        await safeDel(CACHE_KEYS.AUTH_USER(userId));

        return user;
    },
    async updateAura(userId, auraEnabled) {
        if (typeof auraEnabled !== "boolean") {
            throw new ApiError(400, "Aura preference must be a boolean.");
        }
        const user = await ensureUser(userId);
        user.set("badgeAuraEnabled", auraEnabled);
        user.set("avatarDisplay", auraEnabled ? "badge" : "profile");
        await user.save();
        await Promise.all([
            safeDel(CACHE_KEYS.USER_PROFILE(userId)),
            safeDel(CACHE_KEYS.AUTH_USER(userId)),
            safeDel(CACHE_KEYS.BATTLE_ANALYTICS(userId)),
            ...Array.from({ length: 10 }, (_, index) =>
                safeDel(CACHE_KEYS.LEADERBOARD_TOP(index + 1))
            )
        ]);
        return {
            badgeAuraEnabled: user.badgeAuraEnabled,
            avatarDisplay: user.avatarDisplay
        };
    },
    async requestFriend(userId, targetId) {
        if (String(userId) === String(targetId)) throw new ApiError(400, "You cannot add yourself.");
        if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(targetId)) {
            throw new ApiError(400, "User id is invalid.");
        }
        const now = new Date();
        const session = await mongoose.startSession();
        let username;
        try {
            await session.withTransaction(async () => {
                const user = await User.findById(userId).select("_id username status friends").session(session);
                const target = await User.findById(targetId).select("_id status friends").session(session);
                if (!user || !target) throw new ApiError(404, "User not found.");
                if (user.status !== "ACTIVE" || target.status !== "ACTIVE") {
                    throw new ApiError(409, "Friend requests are available only between active accounts.");
                }
                const existing = relation(user, targetId);
                const reverse = relation(target, userId);
                const status = resolveFriendStatus(existing, reverse, userId, targetId);
                if (status.friendStatus === "friends") throw new ApiError(409, "You are already friends.");
                if (status.friendshipStatus === "pending_in") {
                    throw new ApiError(409, "They already sent you a friend request. Accept it from Notifications.");
                }
                if (status.friendshipStatus === "pending_out") {
                    const sentAt = new Date(status.requestSentAt || existing?.updatedAt || "").getTime();
                    const elapsed = Number.isFinite(sentAt) ? Date.now() - sentAt : 0;
                    if (elapsed < FRIEND_REQUEST_RESEND_COOLDOWN_MS) {
                        const hoursRemaining = Math.ceil((FRIEND_REQUEST_RESEND_COOLDOWN_MS - elapsed) / (60 * 60 * 1000));
                        throw new ApiError(429, `You can send a new request in ${hoursRemaining} hour(s).`);
                    }
                }
                const senderResult = await replaceFriendRelation(userId, target._id, user._id, "requested", now, session);
                const targetResult = await replaceFriendRelation(target._id, user._id, user._id, "requested", now, session);
                if (senderResult.matchedCount !== 1 || targetResult.matchedCount !== 1) {
                    throw new ApiError(404, "User not found.");
                }
                username = user.username;
            });
        } finally {
            await session.endSession();
        }
        let notificationCreated = false;
        try {
            await NotificationService.removeFriendRequest(targetId, userId);
        } catch (error) {
            AppLogger.error("Stale friend request notification cleanup failed.", error, {
                component: "friendship",
                requesterId: String(userId),
                targetId: String(targetId)
            });
        }
        try {
            await NotificationService.create({ recipient: targetId, actor: userId, type: "friend_request", payload: { username } });
            notificationCreated = true;
        } catch (error) {
            AppLogger.error("Friend request saved but notification delivery failed.", error, {
                component: "friendship",
                requesterId: String(userId),
                targetId: String(targetId)
            });
        }
        return { requested: true, notificationCreated };
    },
    async cancelFriendRequest(userId, targetId) {
        if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(targetId)) {
            throw new ApiError(400, "User id is invalid.");
        }
        if (String(userId) === String(targetId)) {
            throw new ApiError(400, "You cannot cancel your own request.");
        }
        const session = await mongoose.startSession();
        try {
            await session.withTransaction(async () => {
                const user = await User.findById(userId).select("_id friends").session(session);
                const target = await User.findById(targetId).select("_id friends").session(session);
                if (!user || !target) throw new ApiError(404, "User not found.");
                const existing = relation(user, targetId);
                const reverse = relation(target, userId);
                const status = resolveFriendStatus(existing, reverse, userId, targetId);
                if (status.friendStatus === "friends") {
                    throw new ApiError(409, "Cannot cancel an accepted friendship. Use unfriend instead.");
                }
                if (status.friendshipStatus !== "pending_out") {
                    throw new ApiError(403, "You can only cancel requests you sent.");
                }
                const senderResult = await removeFriendRelation(userId, targetId, session);
                const targetResult = await removeFriendRelation(targetId, userId, session);
                if (senderResult.matchedCount !== 1 || targetResult.matchedCount !== 1) {
                    throw new ApiError(404, "Friend request not found.");
                }
            });
        } finally {
            await session.endSession();
        }
        try {
            await NotificationService.removeFriendRequest(targetId, userId);
        } catch (error) {
            AppLogger.error("Friend request cancelled but notification cleanup failed.", error, {
                component: "friendship",
                requesterId: String(userId),
                targetId: String(targetId)
            });
        }
        return { cancelled: true };
    },
    async respondFriend(userId, requesterId, accept) {
        if (typeof accept !== "boolean") {
            throw new ApiError(400, "A boolean accept value is required.");
        }
        if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(requesterId)) {
            throw new ApiError(400, "User id is invalid.");
        }
        if (String(userId) === String(requesterId)) {
            throw new ApiError(400, "You cannot respond to your own friend request.");
        }
        const now = new Date();
        const session = await mongoose.startSession();
        let username;
        let status;
        let changed = false;
        try {
            await session.withTransaction(async () => {
                username = undefined;
                status = undefined;
                changed = false;
                const user = await User.findById(userId).select("_id username friends").session(session);
                const requester = await User.findById(requesterId).select("_id friends").session(session);
                if (!user || !requester) throw new ApiError(404, "Friend request not found.");
                const item = relation(user, requesterId);
                const reverse = relation(requester, userId);
                const currentStatus = resolveFriendStatus(item, reverse, userId, requesterId);
                if (currentStatus.friendshipStatus !== "pending_in") {
                    if (accept && currentStatus.friendshipStatus === "friends") {
                        status = "accepted";
                        return;
                    }
                    throw new ApiError(409, "This friend request is no longer pending. Refresh your requests.");
                }
                status = accept ? "accepted" : "rejected";
                const userResult = await replaceFriendRelation(userId, requesterId, requesterId, status, now, session);
                const requesterResult = await replaceFriendRelation(requesterId, userId, requesterId, status, now, session);
                if (userResult.matchedCount !== 1 || requesterResult.matchedCount !== 1) {
                    throw new ApiError(404, "Friend request not found.");
                }
                username = user.username;
                changed = true;
            });
        } finally {
            await session.endSession();
        }
        try {
            await NotificationService.removeFriendRequest(userId, requesterId);
        } catch (error) {
            AppLogger.error("Friend request response saved but notification cleanup failed.", error, {
                component: "friendship",
                recipientId: String(userId),
                requesterId: String(requesterId)
            });
        }
        if (changed) {
            try {
                await NotificationService.create({ recipient: requesterId, actor: userId, type: accept ? "friend_request_accepted" : "friend_request_rejected", payload: { username } });
            } catch (error) {
                AppLogger.error("Friend request response notification delivery failed.", error, {
                    component: "friendship",
                    recipientId: String(userId),
                    requesterId: String(requesterId)
                });
            }
        }
        if (accept) {
            try {
                const { ChatService } = await import("../chat/chat.service.js");
                await ChatService.setFriendshipStatus(userId, requesterId, true);
            } catch (error) {
                AppLogger.error("Friend request accepted but chat status synchronization failed.", error, {
                    component: "friendship",
                    userId: String(userId),
                    requesterId: String(requesterId)
                });
            }
        }
        return { status, unchanged: !changed };
    },
    async unfriend(userId, otherId) {
        if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(otherId)) {
            throw new ApiError(400, "User id is invalid.");
        }
        if (String(userId) === String(otherId)) throw new ApiError(400, "You cannot remove yourself.");
        const user = await ensureUser(userId);
        const other = await ensureUser(otherId);
        const existing = relation(user, otherId);
        const reverse = relation(other, userId);
        if (existing?.status !== "accepted" && reverse?.status !== "accepted") {
            throw new ApiError(409, "You are not friends with this user.");
        }
        const session = await mongoose.startSession();
        try {
            await session.withTransaction(async () => {
                const ownerResult = await removeFriendRelation(userId, otherId, session);
                const otherResult = await removeFriendRelation(otherId, userId, session);
                if (ownerResult.modifiedCount !== 1 && otherResult.modifiedCount !== 1) {
                    throw new ApiError(409, "Friendship changed. Please refresh and try again.");
                }
            });
        } finally {
            await session.endSession();
        }
        const { ChatService } = await import("../chat/chat.service.js");
        await ChatService.setFriendshipStatus(userId, otherId, false);
        return { friendStatus: "none" };
    },
    async isFriend(userId, otherId) {
        const [user, other] = await Promise.all([
            User.findById(userId).select("friends").lean(),
            User.findById(otherId).select("friends").lean()
        ]);
        return resolveFriendStatus(
            relation(user, otherId),
            relation(other, userId),
            userId,
            otherId
        ).friendStatus === "friends";
    }
};