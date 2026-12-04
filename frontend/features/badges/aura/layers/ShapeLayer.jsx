"use client";

import { lazy, Suspense } from "react";

const SHAPES = {
    architect: lazy(() => import("../shapes/ArchitectShape")),
    king: lazy(() => import("../shapes/KingShape")),
    killer: lazy(() => import("../shapes/KillerShape")),
    deadEye: lazy(() => import("../shapes/DeadEyeShape")),
    titan: lazy(() => import("../shapes/TitanShape"))
};

export default function ShapeLayer({ badge }) {
    const Shape = SHAPES[badge];
    if (!Shape) return null;
    return (
        <Suspense fallback={null}>
            <Shape/>
        </Suspense>
    );
}
