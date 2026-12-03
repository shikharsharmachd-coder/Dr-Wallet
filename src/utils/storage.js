/*==========================================
  LOCAL STORAGE HELPERS
  Same keys as the original HTML site, so existing
  accounts and records keep working after the switch.
==========================================*/

export const USERS_KEY = "drwallet_users";
export const SESSION_KEY = "drwallet_session";
export const THEME_KEY = "drwallet_theme";

export function readJSON(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch {
        return fallback;
    }
}

export function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

export function getUsers() {
    return readJSON(USERS_KEY, []);
}

export function saveUsers(users) {
    writeJSON(USERS_KEY, users);
}

export function readSession() {
    return readJSON(SESSION_KEY, null);
}

export function toSession(user) {
    return {
        name: user.name,
        username: user.username || "",
        displayPreference: user.displayPreference || "name",
        email: user.email,
    };
}

export function getInitials(name = "") {
    return name
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
}

/** A Promise that resolves after `ms` — used to simulate a network request. */
export function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
