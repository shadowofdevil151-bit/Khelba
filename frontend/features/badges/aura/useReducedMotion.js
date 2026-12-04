"use client";

import { useEffect, useState } from "react";

export default function useReducedMotion() {
    const [reduced, setReduced] = useState(false);

    useEffect(() => {
        const query = window.matchMedia("(prefers-reduced-motion: reduce)");
        const sync = () => setReduced(query.matches);
        sync();
        if (query.addEventListener) query.addEventListener("change", sync);
        else query.addListener(sync);
        return () => {
            if (query.removeEventListener) query.removeEventListener("change", sync);
            else query.removeListener(sync);
        };
    }, []);

    return reduced;
}
