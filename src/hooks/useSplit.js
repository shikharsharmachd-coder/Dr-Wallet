import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase.js";

/*==========================================
  SPLIT WITH FRIENDS: data from Supabase

  groups   = groups I belong to (private or public)
  discover = public groups I'm not in yet (anyone can look first)
  Each group comes with its members and bills.
  The list refreshes every 15 seconds while open, and when you
  come back to the tab, so friends' bills show up on their own.
==========================================*/

const friendly = (error) => {
    const msg = error?.message || "";
    if (/relation .* does not exist|split_groups|schema cache/i.test(msg)) {
        return "Split needs the new database tables. Run migration 003 in Supabase.";
    }
    if (/No group with that code/i.test(msg)) return "No group has that code. Check it and try again.";
    if (/fetch/i.test(msg)) return "Can't reach the server. Check your internet.";
    return msg || "Something went wrong. Please try again.";
};

async function loadEverything(userId) {
    const [g, m, b] = await Promise.all([
        supabase.from("split_groups").select("*").order("created_at", { ascending: false }),
        supabase.from("split_members").select("*").order("created_at", { ascending: true }),
        supabase.from("split_bills").select("*").order("created_at", { ascending: false }),
    ]);
    const error = g.error || m.error || b.error;
    if (error) throw error;

    // Row Level Security already limits this to groups I can see:
    // my groups, plus every public group.
    const groups = g.data.map((group) => {
        const members = m.data.filter((x) => x.group_id === group.id);
        const me = members.find((x) => x.user_id === userId) || null;
        return {
            ...group,
            members,
            bills: b.data.filter((x) => x.group_id === group.id),
            me,
            isOwner: group.owner_id === userId,
        };
    });
    return {
        groups: groups.filter((x) => x.me || x.isOwner),
        discover: groups.filter((x) => !x.me && !x.isOwner && x.is_public),
    };
}

export function useSplit(userId) {
    const [state, setState] = useState({ groups: [], discover: [], loading: true, error: "" });
    const alive = useRef(true);

    const refresh = useCallback(async () => {
        if (!userId) return;
        try {
            const next = await loadEverything(userId);
            if (alive.current) setState({ ...next, loading: false, error: "" });
        } catch (err) {
            if (alive.current) setState((s) => ({ ...s, loading: false, error: friendly(err) }));
        }
    }, [userId]);

    useEffect(() => {
        alive.current = true;
        refresh();
        const timer = setInterval(() => document.visibilityState === "visible" && refresh(), 15000);
        const onVisible = () => document.visibilityState === "visible" && refresh();
        document.addEventListener("visibilitychange", onVisible);
        return () => {
            alive.current = false;
            clearInterval(timer);
            document.removeEventListener("visibilitychange", onVisible);
        };
    }, [refresh]);

    /** Run a Supabase call, then reload. Returns { ok, data, error }. */
    const run = useCallback(
        async (fn) => {
            const res = await fn();
            if (res?.error) return { ok: false, error: friendly(res.error) };
            await refresh();
            return { ok: true, data: res?.data };
        },
        [refresh]
    );

    const actions = {
        refresh,
        createGroup: ({ name, icon, isPublic, friends }) =>
            run(async () => {
                const res = await supabase
                    .from("split_groups")
                    .insert({ name: name.trim(), icon, is_public: isPublic })
                    .select()
                    .single();
                if (res.error) return res;
                const names = friends.map((f) => f.trim()).filter(Boolean);
                if (names.length) {
                    const add = await supabase.from("split_members").insert(names.map((n) => ({ group_id: res.data.id, name: n })));
                    if (add.error) return add;
                }
                return res;
            }),
        setPublic: (groupId, isPublic) => run(() => supabase.from("split_groups").update({ is_public: isPublic }).eq("id", groupId)),
        deleteGroup: (groupId) => run(() => supabase.from("split_groups").delete().eq("id", groupId)),
        joinByCode: (code) => run(() => supabase.rpc("join_group", { p_code: code })),
        leaveGroup: (groupId) => run(() => supabase.rpc("leave_group", { p_group: groupId })),
        addFriend: (groupId, name) => run(() => supabase.from("split_members").insert({ group_id: groupId, name: name.trim() })),
        removeFriend: (memberId) => run(() => supabase.from("split_members").delete().eq("id", memberId)),
        addBill: ({ groupId, title, amount, paidBy, splitAmong }) =>
            run(() =>
                supabase.from("split_bills").insert({
                    group_id: groupId,
                    title: title.trim(),
                    amount: Number(amount),
                    paid_by: paidBy,
                    split_among: splitAmong,
                    kind: "bill",
                })
            ),
        settle: ({ groupId, from, to, amount }) =>
            run(() =>
                supabase.from("split_bills").insert({
                    group_id: groupId,
                    title: "Settled up",
                    amount: Number(amount),
                    paid_by: from,
                    split_among: [to],
                    kind: "settle",
                })
            ),
        deleteBill: (billId) => run(() => supabase.from("split_bills").delete().eq("id", billId)),
    };

    return [state, actions];
}
