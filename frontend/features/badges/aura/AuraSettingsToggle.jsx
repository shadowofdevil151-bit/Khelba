"use client";

import BadgeAura from "@/components/BadgeAura";
import { getBadgePortraitUrl, getPlayerBadgeInfo } from "./auraTypes";
import useAuraSettings from "./useAuraSettings";

export default function AuraSettingsToggle({ player, onPlayerUpdated }) {
    const { auraEnabled, saving, error, updateAuraEnabled } = useAuraSettings(player, onPlayerUpdated);
    const previewPlayer = {
        ...player,
        badgeAuraEnabled: auraEnabled,
        avatarDisplay: auraEnabled ? "badge" : "profile"
    };
    const badgeInfo = { ...getPlayerBadgeInfo(previewPlayer), auraEnabled };
    const avatarUrl = getBadgePortraitUrl(previewPlayer) || player?.avatar?.url || player?.profile?.avatar?.url;
    const username = player?.username || "তুমি";

    return (
        <section className="aura-settings-card">
            <div className="aura-settings-card__preview">
                <BadgeAura {...badgeInfo} size="md" className="aura-settings-card__avatar">
                    <span className="aura-settings-card__avatar-content">
                        {avatarUrl ? <img src={avatarUrl} alt="" loading="lazy" decoding="async"/> : username.slice(0, 1).toUpperCase()}
                    </span>
                </BadgeAura>
                <div className="min-w-0">
                    <h3 className="font-semibold text-white">ব্যাজ প্রোফাইল ও অরা</h3>
                    <p className="mt-1 text-xs leading-5 text-zinc-400">
                        {badgeInfo.badge
                        ? "চালু করলে আপনার প্রোফাইল ছবির বদলে ব্যাজ দেখাবে এবং অন্যরাও অরা দেখতে পাবে।"
                        : "ব্যাজ পেলে এটি চালু করে ব্যাজ-প্রোফাইল ও অরা দেখাতে পারবেন।"}
                    </p>
                </div>
            </div>
            <label className="relative inline-flex shrink-0 cursor-pointer items-center">
                <input
                    type="checkbox"
                    role="switch"
                    aria-label="ব্যাজ প্রোফাইল ও অরা সবার জন্য দেখান"
                    checked={auraEnabled}
                    disabled={saving}
                    onChange={(event) => updateAuraEnabled(event.target.checked)}
                    className="peer sr-only"
                />
                <span className="h-7 w-12 rounded-full bg-white/15 transition-colors peer-checked:bg-amber-500 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-amber-300"/>
                <span className="pointer-events-none absolute left-1 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5"/>
            </label>
            {saving && <span className="aura-settings-card__status" role="status">সংরক্ষণ হচ্ছে…</span>}
            {error && <p className="aura-settings-card__error" role="alert">{error}</p>}
        </section>
    );
}
