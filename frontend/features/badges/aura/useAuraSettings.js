"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { auraSettingsService } from "./auraSettingsService";
import { getPlayerBadgeInfo, withAuraEnabled } from "./auraTypes";

export default function useAuraSettings(player, onPlayerUpdated) {
    const initialValue = auraSettingsService.getPlayerBadgeInfo(player).auraEnabled;
    const [auraEnabled, setAuraEnabled] = useState(initialValue);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const currentValueRef = useRef(initialValue);
    const savingRef = useRef(false);

    useEffect(() => {
        if (savingRef.current) return;
        const latestValue = getPlayerBadgeInfo(player).auraEnabled;
        currentValueRef.current = latestValue;
        setAuraEnabled(latestValue);
    }, [player]);

    const updateAuraEnabled = useCallback(async (nextValue) => {
        if (typeof nextValue !== "boolean" || savingRef.current || nextValue === currentValueRef.current) return;

        const previousValue = currentValueRef.current;
        savingRef.current = true;
        currentValueRef.current = nextValue;
        setAuraEnabled(nextValue);
        setSaving(true);
        setError("");

        try {
            await auraSettingsService.setAuraEnabled(nextValue);
            onPlayerUpdated?.((currentPlayer) => currentPlayer
                ? withAuraEnabled(currentPlayer, nextValue)
                : currentPlayer);
        } catch (requestError) {
            currentValueRef.current = previousValue;
            setAuraEnabled(previousValue);
            setError(requestError?.message || "Aura preference could not be saved.");
        } finally {
            savingRef.current = false;
            setSaving(false);
        }
    }, [onPlayerUpdated]);

    return { auraEnabled, saving, error, updateAuraEnabled };
}
