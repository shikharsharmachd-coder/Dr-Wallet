import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "../lib/supabase.js";

const AuthContext = createContext(null);

/*==========================================
  AUTH & SESSION (Supabase)
  Supabase Auth checks passwords (stored hashed on the server).
  Name, username, college etc. live in the "profiles" table.
  The functions keep the same names and shapes as the old
  localStorage version, so the pages barely changed.
==========================================*/

/** Database row (snake_case) -> the shape the UI uses (camelCase). */
function rowToAccount(row) {
    return {
        id: row.id,
        email: row.email,
        name: row.name || "",
        username: row.username || "",
        displayPreference: row.display_preference || "name",
        phone: row.phone || "",
        pincode: row.pincode || "",
        college: row.college || "",
        studentClass: row.student_class || "",
    };
}

/** If the profile row can't be read, fall back to what was sent at sign-up. */
function userToAccount(user) {
    const m = user.user_metadata || {};
    return rowToAccount({ id: user.id, email: user.email, ...m, student_class: m.studentClass });
}

function toSession(account) {
    return {
        id: account.id,
        name: account.name,
        username: account.username || "",
        displayPreference: account.displayPreference || "name",
        email: account.email,
    };
}

/** Turn Supabase error text into something a student understands. */
function friendlyAuthError(error) {
    if (!isSupabaseConfigured) return "This copy of the site isn't connected to the database (missing Supabase settings)";
    const msg = (error?.message || "").toLowerCase();
    if (msg.includes("invalid login")) return "Username/email or password is incorrect";
    if (msg.includes("email not confirmed")) return "Please confirm your email first (check your inbox)";
    if (msg.includes("rate limit") || msg.includes("too many")) return "Too many attempts. Please wait a minute and try again";
    if (msg.includes("fetch")) return "Can't reach the server. Check your internet connection";
    return error?.message || "Something went wrong. Please try again";
}

export function AuthProvider({ children }) {
    const [authUser, setAuthUser] = useState(null); // Supabase user, or null
    const [account, setAccount] = useState(null); // profile row (camelCase)
    const [initialized, setInitialized] = useState(false);

    // Restore the saved login on page load, then follow logins/logouts
    // (including ones in other tabs).
    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => {
            setAuthUser(data.session?.user ?? null);
            setInitialized(true);
        });
        const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
            setAuthUser(s?.user ?? null);
        });
        return () => sub.subscription.unsubscribe();
    }, []);

    const loadProfile = useCallback(async (user) => {
        const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
        const next = !error && data ? rowToAccount(data) : userToAccount(user);
        setAccount(next);
        return next;
    }, []);

    // Load the profile whenever a different user logs in.
    const userId = authUser?.id;
    useEffect(() => {
        if (!authUser) {
            setAccount(null);
            return;
        }
        if (account?.id !== authUser.id) loadProfile(authUser);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId]);

    // "ready" = we know whether someone is logged in AND have their profile.
    const ready = initialized && (!authUser || account?.id === authUser.id);
    const session = ready && account ? toSession(account) : null;

    const logout = () => {
        setAccount(null);
        setAuthUser(null);
        supabase.auth.signOut();
    };

    /** Resolves with the user, or rejects with an Error. Accepts email or username. */
    const signIn = async (identifier, password) => {
        let email = identifier.trim().toLowerCase();
        if (!email.includes("@")) {
            const { data, error } = await supabase.rpc("email_for_username", { p_username: email });
            if (error) throw new Error(friendlyAuthError(error));
            if (!data) throw new Error("Username/email or password is incorrect");
            email = data;
        }
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw new Error(friendlyAuthError(error));
        setAuthUser(data.user);
        return toSession(await loadProfile(data.user));
    };

    /** Resolves with the new user, or rejects with { field, message }. */
    const signUp = async (newUser) => {
        if (newUser.username && !(await isUsernameAvailable(newUser.username))) {
            throw { field: "username", message: "That username is already taken" };
        }
        const { password, email, ...details } = newUser;
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: details, emailRedirectTo: window.location.origin + import.meta.env.BASE_URL },
        });
        if (error) {
            const msg = error.message.toLowerCase();
            if (msg.includes("already registered") || msg.includes("already exists")) {
                throw { field: "email", message: "An account with this email already exists" };
            }
            if (msg.includes("password")) throw { field: "password", message: error.message };
            throw { field: "email", message: friendlyAuthError(error) };
        }
        if (!data.session) {
            // Email confirmation is switched on in Supabase.
            throw { field: "email", message: "Account created! Check your inbox to confirm your email, then sign in" };
        }
        setAuthUser(data.user);
        return toSession(await loadProfile(data.user));
    };

    /** Emails a reset link. The link opens /reset-password on this same site. */
    const sendPasswordReset = async (email) => {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
            redirectTo: window.location.origin + import.meta.env.BASE_URL + "reset-password",
        });
        if (error) throw new Error(friendlyAuthError(error));
    };

    /** Sets a new password for whoever is logged in (used after a reset link). */
    const setNewPassword = async (newPassword) => {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) {
            if ((error.message || "").toLowerCase().includes("different from the old")) {
                throw new Error("New password must be different from your old one");
            }
            throw new Error(friendlyAuthError(error));
        }
    };

    /** Change password from the profile menu: checks the current one first. */
    const changePassword = async (currentPassword, newPassword) => {
        const { error } = await supabase.auth.signInWithPassword({ email: account.email, password: currentPassword });
        if (error) throw { field: "current", message: "Current password is incorrect" };
        try {
            await setNewPassword(newPassword);
        } catch (err) {
            throw { field: "next", message: err.message };
        }
    };

    const getAccount = () => account;

    const updateProfile = async (fields) => {
        const row = {
            name: fields.name,
            username: fields.username ? fields.username.trim() : null,
            display_preference: fields.displayPreference,
            phone: fields.phone,
            pincode: fields.pincode,
            college: fields.college,
            student_class: fields.studentClass,
        };
        const { data, error } = await supabase.from("profiles").update(row).eq("id", account.id).select().single();
        if (error) {
            if (error.code === "23505") throw new Error("That username is already taken");
            throw new Error(friendlyAuthError(error));
        }
        const next = rowToAccount(data);
        setAccount(next);
        return toSession(next);
    };

    /** Name shown in the dashboard greeting, honouring the display preference. */
    const getDisplayName = () => {
        if (!session) return "";
        return session.displayPreference === "username" && session.username ? session.username : session.name;
    };

    /** Name shown in the navbar avatar button (username first, like the original). */
    const getMenuName = () => (session ? session.username || getDisplayName() : "");

    return (
        <AuthContext.Provider
            value={{
                session,
                ready,
                signIn,
                signUp,
                logout,
                updateProfile,
                sendPasswordReset,
                setNewPassword,
                changePassword,
                getAccount,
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

/** Asks the server whether a username is free (true/false). */
export async function isUsernameAvailable(username, exceptId = null) {
    const { data, error } = await supabase.rpc("username_available", {
        p_username: username.trim(),
        p_except: exceptId,
    });
    return error ? true : Boolean(data); // if the check fails, let the database decide on save
}

/**
 * Live "is this username taken?" check while typing.
 * Waits 400ms after the last keystroke before asking the server.
 */
export function useUsernameTaken(username, exceptId = null) {
    const [result, setResult] = useState({ name: "", taken: false });
    const trimmed = (username || "").trim();

    useEffect(() => {
        if (!trimmed) return;
        let cancelled = false;
        const timer = setTimeout(async () => {
            const available = await isUsernameAvailable(trimmed, exceptId);
            if (!cancelled) setResult({ name: trimmed.toLowerCase(), taken: !available });
        }, 400);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [trimmed, exceptId]);

    // Only report "taken" for the name currently typed.
    return Boolean(trimmed) && result.name === trimmed.toLowerCase() && result.taken;
}
