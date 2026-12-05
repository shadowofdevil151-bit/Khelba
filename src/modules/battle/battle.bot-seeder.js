import { randomBytes, randomInt } from "node:crypto";
import { BATTLE_BOT_POOL_KEY, BATTLE_USER_KEY_PREFIX } from "./battle.constants.js";

const BOT_USERNAMES = [
    "rafiqulislam", "imrafiq", "nusratjahan", "tanvirahmed",
    "sadiaakter", "mehedihasan", "tasnimara", "shuvo",
    "fahim", "jannatul", "arif", "sumaiya",
    "rakib", "nabila", "sakib", "rumana",
    "imran", "farhana", "riad", "ayesha",
    "kamal", "tania", "biplob", "mitu",
    "sajib", "rina", "asif", "nadia",
    "rahim", "shirin", "jahid", "tariq"
];

const EDUCATION_LEVELS = ["SSC", "HSC"];
const EDUCATION_STREAMS = ["SCIENCE", "ARTS", "COMMERCE"];

const SYNC_BOT_POOL_SCRIPT = `
redis.call('DEL', KEYS[1])
local available = 0
for index, botId in ipairs(ARGV) do
    if redis.call('EXISTS', KEYS[index + 1]) == 0 then
        available = available + redis.call('SADD', KEYS[1], botId)
    end
end
return available
`;

const selectBotUsers = async (userModel) => userModel
    .find({ username: { $in: BOT_USERNAMES } })
    .select("_id username status")
    .lean();

const createBotUser = (userModel, username) => userModel.create({
    username,
    email: `${username}@khelba.local`,
    password: randomBytes(32).toString("hex"),
    provider: "LOCAL",
    role: "MEMBER",
    tier: "FREE",
    isEmailVerified: true,
    status: "ACTIVE",
    profile: {
        education_level: EDUCATION_LEVELS[randomInt(0, EDUCATION_LEVELS.length)],
        education_year: randomInt(1, 3),
        education_stream: EDUCATION_STREAMS[randomInt(0, EDUCATION_STREAMS.length)]
    },
    avatar: {
        publicId: null,
        url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}&backgroundColor=b6e3f4,c0aede,d1d4f9`,
        mimeType: "image/svg+xml"
    }
});

export async function seedBattleBots({ userModel, redisClient } = {}) {
    if (!userModel || !redisClient || typeof redisClient.eval !== "function") {
        throw new TypeError("Battle bot seeding requires a user model and Redis client.");
    }

    const existing = await selectBotUsers(userModel);
    const usersByName = new Map(existing.map((user) => [user.username, user]));
    let createdCount = 0;

    for (const username of BOT_USERNAMES) {
        if (usersByName.has(username)) continue;
        try {
            const user = await createBotUser(userModel, username);
            usersByName.set(username, user);
            createdCount += 1;
        } catch (error) {
            if (error?.code !== 11000) throw error;
            const user = await userModel.findOne({ username }).select("_id username status").lean();
            if (!user) throw error;
            usersByName.set(username, user);
        }
    }

    const activeBotIds = BOT_USERNAMES
        .map((username) => usersByName.get(username))
        .filter((user) => user?.status === "ACTIVE")
        .map((user) => String(user._id));
    const roomKeys = activeBotIds.map((userId) => `${BATTLE_USER_KEY_PREFIX}${userId}:room`);
    const availableCount = Number(await redisClient.eval(
        SYNC_BOT_POOL_SCRIPT,
        roomKeys.length + 1,
        BATTLE_BOT_POOL_KEY,
        ...roomKeys,
        ...activeBotIds
    ));

    return {
        totalBots: activeBotIds.length,
        createdBots: createdCount,
        availableBots: availableCount
    };
}
