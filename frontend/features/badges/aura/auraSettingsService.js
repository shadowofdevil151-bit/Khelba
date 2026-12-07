import { api } from "../../../lib/api.js";
import { getPlayerBadgeInfo } from "./auraTypes.js";

export function createAuraSettingsService(request = api) {
    return {
        getPlayerBadgeInfo,
        setAuraEnabled(auraEnabled) {
            if (typeof auraEnabled !== "boolean") {
                throw new TypeError("Aura preference must be a boolean.");
            }
            return request("/users/me/aura", {
                method: "PATCH",
                body: JSON.stringify({ auraEnabled })
            });
        }
    };
}

export const auraSettingsService = createAuraSettingsService();
