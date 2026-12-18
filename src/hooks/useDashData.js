import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase.js";
import { readJSON, writeJSON } from "../utils/storage.js";

/*==========================================
  Per-account dashboard data: { budget, expenses, fixedCosts, goals, checkins }

  How it works:
  1. The screen shows a copy saved on this device straight away.
  2. The real data is loaded from Supabase (the cloud) and replaces it.
  3. Every change appears instantly, then the hook works out exactly
     what changed and sends only that to Supabase in the background.
  4. When you come back to the tab, it reloads from the cloud, so
     edits made on your phone show up on your laptop (and back).

  The interface is the same as before: [data, update].
==========================================*/

const EMPTY = { budget: null, expenses: [], fixedCosts: [], goals: [], checkins: [] };
const list = (x) => (Array.isArray(x) ? x : []);

function normalize(data) {
    return {
        budget: data?.budget || null,
        expenses: list(data?.expenses),
        fixedCosts: list(data?.fixedCosts),
        goals: list(data?.goals),
        checkins: list(data?.checkins),
    };
}

/* ---------- database rows <-> app objects ---------- */

const expenseFromRow = (r) => ({
    id: r.id,
    item: r.item,
    amount: Number(r.amount),
    category: r.category,
    icon: r.icon,
    color: r.color,
    date: r.date,
    canonicalKey: r.canonical_key || "",
});
const expenseToRow = (e) => ({
    id: e.id,
    item: e.item,
    amount: Number(e.amount),
    category: e.category || "",
    icon: e.icon || "",
    color: e.color || "",
    date: e.date,
    canonical_key: e.canonicalKey || null,
});
const fixedFromRow = (r) => ({
    id: r.id,
    name: r.name,
    amount: Number(r.amount),
    dueDay: r.due_day,
    category: r.category,
    paidMonth: r.paid_month || "",
});
const fixedToRow = (c) => ({
    id: c.id,
    name: c.name,
    amount: Number(c.amount),
    due_day: Number(c.dueDay),
    category: c.category || "",
    paid_month: c.paidMonth || "",
});

const goalFromRow = (r) => ({
    id: r.id,
    name: r.name,
    target: Number(r.target),
    saved: Number(r.saved),
    icon: r.icon,
    createdAt: r.created_at,
});
const goalToRow = (g) => ({
    id: g.id,
    name: g.name,
    target: Number(g.target),
    saved: Number(g.saved || 0),
    icon: g.icon || "fa-piggy-bank",
    created_at: g.createdAt,
});
const checkinFromRow = (r) => ({
    id: r.id,
    budget: Number(r.budget),
    tracked: Number(r.tracked),
    expectedLeft: Number(r.expected_left),
    realBalance: Number(r.real_balance),
    untracked: Number(r.untracked),
    savedAmount: Number(r.saved_amount),
    goalId: r.goal_id || "",
    createdAt: r.created_at,
});
const checkinToRow = (c) => ({
    id: c.id,
    budget: Number(c.budget || 0),
    tracked: Number(c.tracked || 0),
    expected_left: Number(c.expectedLeft || 0),
    real_balance: Number(c.realBalance || 0),
    untracked: Number(c.untracked || 0),
    saved_amount: Number(c.savedAmount || 0),
    goal_id: c.goalId || null,
    created_at: c.createdAt,
});

// Goals and check-ins live in newer tables (migration 003). If those tables
// aren't there yet, the rest of the dashboard still loads.
let extrasMissing = false;
async function optionalRows(query) {
    const res = await query;
    if (res.error) {
        extrasMissing = true;
        console.warn("Savings tables not found yet: run supabase/migrations/003_goals_and_split.sql", res.error);
        return [];
    }
    return res.data;
}

async function fetchAll() {
    const [b, e, f, g, c] = await Promise.all([
        supabase.from("budgets").select("amount, set_at").maybeSingle(),
        supabase.from("expenses").select("*").order("date", { ascending: false }),
        supabase.from("fixed_costs").select("*").order("created_at", { ascending: true }),
        optionalRows(supabase.from("savings_goals").select("*").order("created_at", { ascending: true })),
        optionalRows(supabase.from("month_checkins").select("*").order("id", { ascending: false })),
    ]);
    const error = b.error || e.error || f.error;
    if (error) throw error;
    return {
        budget: b.data ? { amount: Number(b.data.amount), setAt: b.data.set_at } : null,
        expenses: e.data.map(expenseFromRow),
        fixedCosts: f.data.map(fixedFromRow),
        goals: g.map(goalFromRow),
        checkins: c.map(checkinFromRow),
    };
}

/** Rows added/changed in `next`, and ids that disappeared from `prev`. */
function diffById(prev, next) {
    const before = new Map(prev.map((x) => [x.id, JSON.stringify(x)]));
    const nextIds = new Set(next.map((x) => x.id));
    return {
        upserts: next.filter((x) => before.get(x.id) !== JSON.stringify(x)),
        deletes: prev.filter((x) => !nextIds.has(x.id)).map((x) => x.id),
    };
}

/** Send only what changed between two versions of the data. */
async function pushChanges(prev, next) {
    const jobs = [];

    // A budget can be set or edited, never removed (the database refuses deletes too).
    if (next.budget && JSON.stringify(prev.budget) !== JSON.stringify(next.budget)) {
        jobs.push(supabase.from("budgets").upsert({ amount: Number(next.budget.amount), set_at: next.budget.setAt }));
    }

    const ex = diffById(prev.expenses, next.expenses);
    if (ex.upserts.length) jobs.push(supabase.from("expenses").upsert(ex.upserts.map(expenseToRow)));
    if (ex.deletes.length) jobs.push(supabase.from("expenses").delete().in("id", ex.deletes));

    const fc = diffById(prev.fixedCosts, next.fixedCosts);
    if (fc.upserts.length) jobs.push(supabase.from("fixed_costs").upsert(fc.upserts.map(fixedToRow)));
    if (fc.deletes.length) jobs.push(supabase.from("fixed_costs").delete().in("id", fc.deletes));

    const gl = diffById(prev.goals, next.goals);
    if (gl.upserts.length) jobs.push(supabase.from("savings_goals").upsert(gl.upserts.map(goalToRow)));
    if (gl.deletes.length) jobs.push(supabase.from("savings_goals").delete().in("id", gl.deletes));

    const ci = diffById(prev.checkins, next.checkins);
    if (ci.upserts.length) jobs.push(supabase.from("month_checkins").upsert(ci.upserts.map(checkinToRow)));
    if (ci.deletes.length) jobs.push(supabase.from("month_checkins").delete().in("id", ci.deletes));

    const results = await Promise.all(jobs);
    const failed = results.find((r) => r.error);
    if (failed) {
        if (extrasMissing) throw new Error("Savings goals need the new database tables (run migration 003 in Supabase).");
        throw failed.error;
    }
}

/**
 * One-time import: if this account has nothing in the cloud yet but the
 * old (pre-Supabase) version of the site saved data for the same email
 * on this device, upload it so nobody loses their history.
 */
async function importOldLocalData(email, cloud) {
    if (!email || cloud.budget || cloud.expenses.length || cloud.fixedCosts.length) return null;
    const flagKey = `drwallet_imported_${email}`;
    if (localStorage.getItem(flagKey)) return null;
    const old = normalize(readJSON(`drwallet_records_${email}`, null));
    if (!old.budget && !old.expenses.length && !old.fixedCosts.length) return null;
    await pushChanges(EMPTY, old);
    localStorage.setItem(flagKey, new Date().toISOString());
    return old;
}

/**
 * @param {string|undefined} userId  logged-in user's id
 * @param {string|undefined} email   used only for the one-time import of old data
 * @param {(msg: string) => void} [onSyncError]  called if saving to the cloud fails
 */
export function useDashData(userId, email, onSyncError) {
    const cacheKey = `drwallet_cache_${userId || "guest"}`;
    const [state, setState] = useState(() => ({ key: cacheKey, data: normalize(readJSON(cacheKey, EMPTY)) }));

    // Switching accounts: show that account's saved copy.
    let data = state.data;
    if (state.key !== cacheKey) {
        data = normalize(readJSON(cacheKey, EMPTY));
        setState({ key: cacheKey, data });
    }

    // Always-current copy, so `update` works even when called later (e.g. "Undo").
    const latest = useRef(data);
    latest.current = data;
    const errorRef = useRef(onSyncError);
    errorRef.current = onSyncError;

    const apply = useCallback(
        (next) => {
            latest.current = next;
            writeJSON(cacheKey, next);
            setState({ key: cacheKey, data: next });
        },
        [cacheKey]
    );

    // Load from the cloud on open, and again whenever the tab is focused.
    useEffect(() => {
        if (!userId) return;
        let cancelled = false;
        const refresh = async () => {
            try {
                let cloud = await fetchAll();
                const imported = await importOldLocalData(email, cloud);
                if (imported) cloud = await fetchAll();
                if (!cancelled) apply(cloud);
            } catch (err) {
                console.warn("Could not load from Supabase, showing the copy saved on this device.", err);
            }
        };
        refresh();
        const onVisible = () => document.visibilityState === "visible" && refresh();
        document.addEventListener("visibilitychange", onVisible);
        return () => {
            cancelled = true;
            document.removeEventListener("visibilitychange", onVisible);
        };
    }, [userId, email, apply]);

    /**
     * Apply a change: `change(latestData)` returns the new data.
     * The screen updates immediately; the cloud catches up in the background.
     */
    const update = useCallback(
        (change) => {
            const prev = latest.current;
            const next = normalize(change(prev));
            apply(next);
            if (userId) {
                pushChanges(prev, next).catch((err) => {
                    console.error("Saving to Supabase failed", err);
                    errorRef.current?.("Couldn't save that change to the cloud. Check your internet and try again.");
                });
            }
            return next;
        },
        [userId, apply]
    );

    return [data, update];
}
