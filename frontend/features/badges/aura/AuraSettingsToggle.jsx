"use client";

import BadgeAura from "@/components/BadgeAura";
import { getPlayerBadgeInfo } from "./auraTypes";
import useAuraSettings from "./useAuraSettings";

export default function AuraSettingsToggle({ player, onPlayerUpdated }) {
    const { auraEnabled, saving, error, updateAuraEnabled } = useAuraSettings(player, onPlayerUpdated);
    const badgeInfo = getPlayerBadgeInfo(player);
    const avatarUrl = player?.avatar?.url || player?.profile?.avatar?.url;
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
                    <h3 className="font-semibold text-white">ব্যাজ অরা</h3>
                    <p className="mt-1 text-xs leading-5 text-zinc-400">
                        {badgeInfo.badge
                            ? "এটি চালু থাকলে অন্যরাও আপনার অরা দেখতে পাবে।"
                            : "ব্যাজ পেলে তার অরা এখানে প্রিভিউ হবে।"}
                    </p>
                </div>
            </div>
            <label className="relative inline-flex shrink-0 cursor-pointer items-center">
                <input
                    type="checkbox"
                    role="switch"
                    aria-label="ব্যাজ অরা সবার জন্য দেখান"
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
