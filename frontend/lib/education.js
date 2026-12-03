export const educationLevels = [
    { value: "SSC", label: "এসএসসি" },
    { value: "HSC", label: "এইচএসসি" }
];

export const educationStreams = [
    { value: "SCIENCE", label: "বিজ্ঞান" },
    { value: "ARTS", label: "মানবিক" },
    { value: "COMMERCE", label: "ব্যবসায় শিক্ষা" }
];

export function classOptionsForLevel(level) {
    if (level === "SSC") {
        return [
            { value: "9", year: 1 },
            { value: "10", year: 2 }
        ];
    }

    if (level === "HSC") {
        return [
            { value: "11", year: 1 },
            { value: "12", year: 2 }
        ];
    }

    return [];
}

export function educationYearForClass(level, classValue) {
    return classOptionsForLevel(level)
        .find((option) => option.value === String(classValue))?.year ?? null;
}

export function classForEducationYear(level, year) {
    return classOptionsForLevel(level)
        .find((option) => option.year === Number(year))?.value || "";
}

export function educationLevelLabel(level) {
    return educationLevels.find((option) => option.value === level)?.label || "শিক্ষার স্তর";
}
