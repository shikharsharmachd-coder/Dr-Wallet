import { createContext, useContext, useState } from "react";
import { SESSION_KEY, getUsers, readSession, saveUsers, toSession, wait, writeJSON } from "../utils/storage.js";

const AuthContext = createContext(null);

/*==========================================
  AUTH & SESSION
  Accounts live in localStorage (frontend-only project).
  signIn / signUp / updateProfile return Promises, the
  same way a real API call would, so pages use async/await.
==========================================*/

export function AuthProvider({ children }) {
    const [session, setSessionState] = useState(readSession);

    const saveSession = (user) => {
        const next = toSession(user);
        writeJSON(SESSION_KEY, next);
        setSessionState(next);
    };

    const logout = () => {
        localStorage.removeItem(SESSION_KEY);
        setSessionState(null);
    };

    const usernameIsTaken = (username, exceptEmail = null) => {
        const normalized = username.trim().toLowerCase();
        if (!normalized) return false;
        return getUsers().some(
            (u) => u.email !== exceptEmail && (u.username || "").trim().toLowerCase() === normalized
        );
    };

    /** Resolves with the user, or rejects with an Error. */
    const signIn = async (identifier, password) => {
        await wait(500); // pretend we are talking to a server
        const normalized = identifier.trim().toLowerCase();
        const user = getUsers().find(
            (u) =>
                (u.email || "").toLowerCase() === normalized ||
                (u.username || "").toLowerCase() === normalized
        );
        if (!user || user.password !== password) {
            throw new Error("Username/email or password is incorrect");
        }
        saveSession(user);
        return user;
    };

    /** Resolves with the new user, or rejects with { field, message }. */
    const signUp = (newUser) =>
        new Promise((resolve, reject) => {
            setTimeout(() => {
                const users = getUsers();
                if (users.some((u) => u.email === newUser.email)) {
                    reject({ field: "email", message: "An account with this email already exists" });
                    return;
                }
                if (usernameIsTaken(newUser.username)) {
                    reject({ field: "username", message: "That username is already taken" });
                    return;
                }
                saveUsers([...users, newUser]);
                saveSession(newUser);
                resolve(newUser);
            }, 500);
        });

    const getAccount = () => (session ? getUsers().find((u) => u.email === session.email) || null : null);

    const updateProfile = async (fields) => {
        const users = getUsers();
        const updated = users.map((u) => (u.email === session.email ? { ...u, ...fields } : u));
        saveUsers(updated);
        const user = updated.find((u) => u.email === session.email);
        saveSession(user);
        return user;
    };

    /** Name shown in the dashboard greeting, honouring the display preference. */
    const getDisplayName = () => {
        if (!session) return "";
        const account = getAccount() || {};
        const username = session.username || account.username || "";
        const preference = session.displayPreference || account.displayPreference || "name";
        return preference === "username" && username ? username : session.name || account.name || "";
    };

    /** Name shown in the navbar avatar button (username first, like the original). */
    const getMenuName = () => {
        if (!session) return "";
        const account = getAccount() || {};
        return session.username || account.username || getDisplayName();
    };

    return (
        <AuthContext.Provider
            value={{
                session,
                signIn,
                signUp,
                logout,
                updateProfile,
                getAccount,
                usernameIsTaken,
                getDisplayName,
                getMenuName,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
