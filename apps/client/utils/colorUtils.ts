/**
 * Convert a hex color code to a descriptive color name using HSL buckets.
 * e.g. "#c4a882" → "warm beige", "#1a2f4a" → "navy"
 */
export function hexToColorName(hex: string): string {
    const name = _hexToColorName(hex);
    return name.replace(/\b\w/g, (c) => c.toUpperCase());
}

function _hexToColorName(hex: string): string {
    const clean = hex.replace("#", "");
    if (clean.length !== 6) return hex;

    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const d = max - min;
    const s = d === 0 ? 0 : d / (l > 0.5 ? 2 - max - min : max + min);

    // Achromatic neutrals
    if (s < 0.1) {
        if (l < 0.12) return "black";
        if (l < 0.32) return "charcoal";
        if (l < 0.55) return "grey";
        if (l < 0.82) return "light grey";
        return "white";
    }

    // Hue in degrees [0, 360)
    let h = 0;
    if (d > 0) {
        if (max === r) h = (((g - b) / d) % 6) * 60;
        else if (max === g) h = ((b - r) / d + 2) * 60;
        else h = ((r - g) / d + 4) * 60;
        if (h < 0) h += 360;
    }

    // Warm neutrals (low saturation, warm hue)
    if (s < 0.3 && h >= 15 && h < 55) {
        if (l < 0.25) return "dark brown";
        if (l < 0.45) return "brown";
        if (l < 0.65) return "warm beige";
        return "cream";
    }

    const lp = l > 0.7 ? "light " : l < 0.28 ? "dark " : "";
    if (h < 15 || h >= 345) return l < 0.38 ? "burgundy" : `${lp}red`.trim();
    if (h < 30) return s > 0.55 ? `${lp}orange`.trim() : "terracotta";
    if (h < 50) return s > 0.55 ? `${lp}orange`.trim() : l < 0.45 ? "brown" : "tan";
    if (h < 65) return l < 0.45 ? "mustard" : `${lp}yellow`.trim();
    if (h < 85) return l < 0.4 ? "olive" : `${lp}yellow-green`.trim();
    if (h < 150) return l < 0.32 ? "forest green" : `${lp}green`.trim();
    if (h < 170) return `${lp}teal`.trim();
    if (h < 200) return l > 0.55 ? "sky blue" : `${lp}teal`.trim();
    if (h < 255) return l < 0.3 ? "navy" : `${lp}blue`.trim();
    if (h < 280) return l < 0.3 ? "dark purple" : `${lp}purple`.trim();
    if (h < 320) return l > 0.65 ? "blush" : `${lp}pink`.trim();
    if (h < 345) return l < 0.4 ? "mauve" : "blush";
    return "red";
}
