// components/UserAvatar.jsx
"use client";
import BadgeAura from "@/features/badges/aura/BadgeAura";
import { getPlayerBadgeInfo } from "@/features/badges/aura/auraTypes";

// Bulletproof avatar resolver that checks every possible API shape
function getAvatarUrl(user) {
    if (!user) return null;
    if (typeof user.avatar === "string") return user.avatar;
    if (user.avatarUrl) return user.avatarUrl;
    if (user.picture) return user.picture;
    if (user.profileImage) return user.profileImage;
    if (user.avatar?.url) return user.avatar.url;

    const profile = user.profile;
    if (profile) {
        if (typeof profile.avatar === "string") return profile.avatar;
        if (profile.avatarUrl) return profile.avatarUrl;
        if (profile.avatar?.url) return profile.avatar.url;
        if (profile.picture) return profile.picture;
        if (profile.profileImage) return profile.profileImage;
    }
    return null;
}

export default function UserAvatar({
    user,
    size = "md",
    variant = "avatar",
    className = "",
    containerClassName = "",
    fallbackIcon = null,
    showStatus = false,
    online = false,
    forceProfileImage = false
}) {
    if (!user) return null;

    const badgeInfo = getPlayerBadgeInfo(user);
    const auraEnabled = forceProfileImage ? false : badgeInfo.auraEnabled;
    const activeBadge = forceProfileImage ? null : badgeInfo.badge;
    const portraitUrl = getAvatarUrl(user);
    const username = user.username || user.profile?.username || "শিক্ষার্থী";

    const sizeClasses = {
        xs: "h-8 w-8 text-xs",
        sm: "h-9 w-9 text-xs",
        md: "h-10 w-10 text-sm",
        lg: "h-16 w-16 text-lg",
        xl: "h-24 w-24 text-xl"
    };

    const wrapperClass = containerClassName || sizeClasses[size] || sizeClasses.md;

    // ✅ REDUCED SCALE: More reasonable scaling to prevent overflow
    const scaleClass = size === "xl" || size === "lg"
        ? "scale-[1.25]"
        : size === "md"
            ? "scale-[1.15]"
            : "scale-[1.08]";

    let content;

    if (auraEnabled && activeBadge) {
        content = (
            <div className={`relative flex items-center justify-center bg-transparent border-none ${wrapperClass}`}>
                <img
                    src={`/badge-avatars/${activeBadge}.svg`}
                    alt={`${activeBadge} badge`}
                    className={`relative z-20 h-full w-full object-contain ${scaleClass}`}
                />
            </div>
        );
    } else if (portraitUrl) {
        content = (
            <span className={`relative grid place-items-center overflow-hidden rounded-full ${wrapperClass}`}>
                <img
                    src={portraitUrl}
                    alt="Profile"
                    className={`h-full w-full object-cover ${className}`}
                    loading="lazy"
                    decoding="async"
                />
            </span>
        );
    } else {
        content = (
            <span className={`grid place-items-center rounded-full bg-indigo-300/10 font-semibold text-indigo-100 overflow-hidden border border-white/10 ${wrapperClass} ${className}`}>
                {username.slice(0, 1)?.toUpperCase() || fallbackIcon}
            </span>
        );
    }

    if (auraEnabled && activeBadge) {
        return (
            <div className={`relative z-10 flex shrink-0 items-center justify-center ${wrapperClass}`}>
                <BadgeAura
                    badge={activeBadge}
                    auraEnabled={true}
                    size={size === "xl" || size === "lg" ? "lg" : "md"}
                    variant={variant}
                    className={className}
                >
                    {content}
                </BadgeAura>
            </div>
        );
    }

    return (
        <div className={`relative shrink-0 ${containerClassName}`}>
            {content}
            {showStatus && (
                <span
                    aria-hidden="true"
                    className={`absolute -bottom-0.5 -right-0.5 z-30 h-2.5 w-2.5 rounded-full border-2 border-[#14161b] ${online ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,.7)]" : "bg-zinc-500"
                        }`}
                />
            )}
        </div>
    );
}