const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function formatBanglaDigits(value) {
    return String(value ?? "").replace(/\d/g, (digit) => bengaliDigits[Number(digit)]);
}

// Added 'compact' parameter
export function formatBanglaNumber(value, compact = false) {
    const number = Number(value);
    if (!Number.isFinite(number)) return formatBanglaDigits("0");

    // If compact is true and number is 1000 or above, convert to 'k'
    if (compact && number >= 1000) {
        const kValue = number / 1000;
        // Rounds to 1 decimal place (e.g., 2598 -> 2.6k). 
        const formatted = kValue % 1 === 0 ? kValue.toFixed(0) : kValue.toFixed(1);
        return formatBanglaDigits(formatted) + "k";
    }

    const formatted = new Intl.NumberFormat("en-US").format(number);
    return formatBanglaDigits(formatted);
}