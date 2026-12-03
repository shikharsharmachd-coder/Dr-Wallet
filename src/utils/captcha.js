const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I look-alikes
const COLORS = ["#2563EB", "#1D4ED8", "#0F172A", "#10B981", "#3B82F6"];

/** Builds a new captcha: the text plus a random tilt/colour for each letter. */
export function generateCaptcha(length = 6) {
    const letters = Array.from({ length }, () => {
        const char = CHARS[Math.floor(Math.random() * CHARS.length)];
        const rotate = (Math.random() * 30 - 15).toFixed(1);
        const shiftY = (Math.random() * 10 - 5).toFixed(1);
        return {
            char,
            style: {
                transform: `rotate(${rotate}deg) translateY(${shiftY}px)`,
                color: COLORS[Math.floor(Math.random() * COLORS.length)],
            },
        };
    });
    return { text: letters.map((l) => l.char).join(""), letters };
}

export function captchaMatches(captcha, input) {
    const expected = (captcha.text || "").toLowerCase();
    return expected.length > 0 && expected === (input || "").trim().toLowerCase();
}
