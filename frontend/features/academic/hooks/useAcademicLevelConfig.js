"use client";

import { useEffect, useState } from "react";
import { getAcademicLevelConfig } from "../services/academicLevelApi";

export function useAcademicLevelConfig() {
    const [state, setState] = useState({ thresholds: null, loading: true, error: null });

    useEffect(() => {
        let active = true;
        getAcademicLevelConfig()
            .then(({ thresholds }) => {
                if (active) setState({ thresholds, loading: false, error: null });
            })
            .catch((error) => {
                if (active) setState({ thresholds: null, loading: false, error });
            });
        return () => { active = false; };
    }, []);

    return state;
}
