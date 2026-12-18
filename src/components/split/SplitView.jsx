import { useState } from "react";
import Sheet from "../Sheet.jsx";
import { useSplit } from "../../hooks/useSplit.js";
import { useToast } from "../../context/ToastContext.jsx";
import { computeBalances, groupTotal, shareOf, simplifyDebts } from "../../utils/split.js";
import { detectCategory, inr } from "../../utils/dashboard.js";

/*==========================================
  SPLIT WITH FRIENDS
  Laptop: group list on the left, the open group on the right.
  Phone: the list, then the group full-screen with a back button.
==========================================*/

const GROUP_ICONS = ["fa-house", "fa-umbrella-beach", "fa-utensils", "fa-car-side", "fa-champagne-glasses", "fa-people-group"];

const money = (n) => `₹${inr(Math.round(Math.abs(n)))}`;
const when = (iso) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

function Avatar({ name, you }) {
    return <span className={`sv-avatar${you ? " you" : ""}`} title={name}>{(name || "?").slice(0, 1).toUpperCase()}</span>;
}

function BalanceLine({ value }) {
    if (Math.abs(value) < 0.5) return <span className="sv-bal even">All settled</span>;
    return value > 0 ? <span className="sv-bal plus">You're owed {money(value)}</span> : <span className="sv-bal minus">You owe {money(value)}</span>;
}

/* ---------------- sheets ---------------- */

function CreateGroupSheet({ onCreate, onClose }) {
    const [name, setName] = useState("");
    const [icon, setIcon] = useState(GROUP_ICONS[0]);
    const [isPublic, setIsPublic] = useState(false);
    const [friends, setFriends] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    return (
        <Sheet title="New group" subtitle="Hostel room, trip, flatmates, project team…" onClose={onClose}>
            {(close) => (
                <form
                    noValidate
                    onSubmit={async (e) => {
                        e.preventDefault();
                        if (name.trim().length < 2) return setError("Give the group a name");
                        setBusy(true);
                        const res = await onCreate({ name, icon, isPublic, friends: friends.split(",") });
                        setBusy(false);
                        if (!res.ok) return setError(res.error);
                        close();
                    }}
                >
                    <div className="form-group">
                        <label htmlFor="gName">Group name</label>
                        <input id="gName" autoFocus maxLength={60} placeholder="e.g. Room 204" value={name} onChange={(e) => { setName(e.target.value); setError(""); }} />
                    </div>
                    <div className="form-group">
                        <span className="mw-label">Icon</span>
                        <div className="mw-icon-pick" role="radiogroup" aria-label="Group icon">
                            {GROUP_ICONS.map((ic) => (
                                <button type="button" key={ic} role="radio" aria-checked={icon === ic} className={icon === ic ? "on" : ""} onClick={() => setIcon(ic)}>
                                    <i className={`fa-solid ${ic}`}></i>
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="form-group">
                        <span className="mw-label">Who can see it?</span>
                        <div className="sv-vis-pick">
                            <button type="button" className={!isPublic ? "on" : ""} onClick={() => setIsPublic(false)} aria-pressed={!isPublic}>
                                <i className="fa-solid fa-lock"></i>
                                <b>Private</b>
                                <small>Only members. Friends join with the invite code.</small>
                            </button>
                            <button type="button" className={isPublic ? "on" : ""} onClick={() => setIsPublic(true)} aria-pressed={isPublic}>
                                <i className="fa-solid fa-earth-asia"></i>
                                <b>Public</b>
                                <small>Anyone on Dr. Wallet can see it before joining.</small>
                            </button>
                        </div>
                    </div>
                    <div className="form-group">
                        <label htmlFor="gFriends">Friends without the app <span className="optional-tag">(optional, separate with commas)</span></label>
                        <input id="gFriends" placeholder="e.g. Rohan, Isha" value={friends} onChange={(e) => setFriends(e.target.value)} />
                    </div>
                    <span className="error-text" aria-live="polite">{error}</span>
                    <button type="submit" className="mw-btn mw-btn-primary mw-btn-block" disabled={busy}>{busy ? "Creating…" : "Create group"}</button>
                </form>
            )}
        </Sheet>
    );
}

function JoinSheet({ onJoin, onClose }) {
    const [code, setCode] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    return (
        <Sheet title="Join a group" subtitle="Ask a friend for the 6-letter invite code." onClose={onClose}>
            {(close) => (
                <form
                    noValidate
                    onSubmit={async (e) => {
                        e.preventDefault();
                        if (code.trim().length < 4) return setError("Enter the invite code");
                        setBusy(true);
                        const res = await onJoin(code);
                        setBusy(false);
                        if (!res.ok) return setError(res.error);
                        close();
                    }}
                >
                    <div className="form-group">
                        <label htmlFor="jCode">Invite code</label>
                        <input id="jCode" className="sv-code-input" autoFocus maxLength={6} autoCapitalize="characters" placeholder="R204XK" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(""); }} />
                    </div>
                    <span className="error-text" aria-live="polite">{error}</span>
                    <button type="submit" className="mw-btn mw-btn-primary mw-btn-block" disabled={busy}>{busy ? "Joining…" : "Join group"}</button>
                </form>
            )}
        </Sheet>
    );
}

function AddBillSheet({ group, onAdd, onLogShare, onClose }) {
    const [title, setTitle] = useState("");
    const [amount, setAmount] = useState("");
    const [paidBy, setPaidBy] = useState(group.me?.id || group.members[0]?.id);
    const [among, setAmong] = useState(group.members.map((m) => m.id));
    const [logMine, setLogMine] = useState(true);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const n = Number(amount) || 0;
    const myShare = group.me && among.includes(group.me.id) ? shareOf({ amount: n, split_among: among }, group.me.id) : 0;

    const toggle = (id) => setAmong((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

    return (
        <Sheet title="Add a bill" subtitle={group.name} onClose={onClose}>
            {(close) => (
                <form
                    noValidate
                    onSubmit={async (e) => {
                        e.preventDefault();
                        if (title.trim().length < 2) return setError("What was it for?");
                        if (n <= 0) return setError("Enter the amount");
                        if (among.length === 0) return setError("Pick at least one person to split with");
                        setBusy(true);
                        const res = await onAdd({ groupId: group.id, title, amount: n, paidBy, splitAmong: among });
                        setBusy(false);
                        if (!res.ok) return setError(res.error);
                        if (logMine && myShare > 0) onLogShare?.(title.trim(), myShare);
                        close();
                    }}
                >
                    <label className="mw-big-amount">
                        <span>₹</span>
                        <input type="number" inputMode="decimal" min="1" placeholder="0" aria-label="Bill amount" value={amount} onChange={(e) => { setAmount(e.target.value); setError(""); }} />
                    </label>
                    <div className="form-group">
                        <label htmlFor="bTitle">What was it for?</label>
                        <input id="bTitle" autoFocus maxLength={80} placeholder="e.g. Wi-Fi bill, Pizza night" value={title} onChange={(e) => { setTitle(e.target.value); setError(""); }} />
                    </div>
                    <div className="form-group">
                        <label htmlFor="bPaid">Paid by</label>
                        <select id="bPaid" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
                            {group.members.map((m) => <option key={m.id} value={m.id}>{m.id === group.me?.id ? `${m.name} (you)` : m.name}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <span className="mw-label">Split equally between</span>
                        <div className="mw-chips">
                            {group.members.map((m) => (
                                <button type="button" key={m.id} className={`mw-chip${among.includes(m.id) ? " on" : ""}`} aria-pressed={among.includes(m.id)} onClick={() => toggle(m.id)}>
                                    {among.includes(m.id) && <i className="fa-solid fa-check"></i>} {m.name}
                                </button>
                            ))}
                        </div>
                        {n > 0 && among.length > 0 && <small className="mw-muted">₹{inr(Math.round((n / among.length) * 100) / 100)} each</small>}
                    </div>
                    {myShare > 0 && onLogShare && (
                        <label className="mw-check">
                            <input type="checkbox" checked={logMine} onChange={(e) => setLogMine(e.target.checked)} />
                            <span>Also add my share (₹{inr(myShare)}) to my spends</span>
                        </label>
                    )}
                    <span className="error-text" aria-live="polite">{error}</span>
                    <button type="submit" className="mw-btn mw-btn-primary mw-btn-block" disabled={busy}>{busy ? "Adding…" : "Add bill"}</button>
                </form>
            )}
        </Sheet>
    );
}

/* ---------------- group detail ---------------- */

function GroupDetail({ group, actions, onBack, onLogShare, preview }) {
    const { showToast } = useToast();
    const [sheet, setSheet] = useState(null);
    const [friendName, setFriendName] = useState("");
    const byId = Object.fromEntries(group.members.map((m) => [m.id, m]));
    const nameOf = (id) => (id === group.me?.id ? "You" : byId[id]?.name || "Someone");
    const balances = computeBalances(group.members, group.bills);
    const payments = simplifyDebts(balances);
    const mine = group.me ? balances[group.me.id] || 0 : 0;
    const total = groupTotal(group.bills);
    const canEdit = Boolean(group.me);

    const say = (res, okMsg) => {
        if (res.ok) showToast(okMsg, "success");
        else showToast(res.error, "error");
        return res;
    };

    const copyCode = async () => {
        try {
            await navigator.clipboard.writeText(group.invite_code);
            showToast(`Invite code ${group.invite_code} copied`, "success");
        } catch {
            showToast(`Invite code: ${group.invite_code}`, "info");
        }
    };

    return (
        <div className="sv-detail">
            <div className="sv-detail-head">
                <button type="button" className="mw-icon-btn sv-back" onClick={onBack} aria-label="Back to groups">
                    <i className="fa-solid fa-arrow-left"></i>
                </button>
                <span className="sv-group-icon lg"><i className={`fa-solid ${group.icon}`}></i></span>
                <div className="sv-detail-title">
                    <h2>{group.name}</h2>
                    <p>
                        <span className={`sv-badge ${group.is_public ? "public" : ""}`}>
                            <i className={`fa-solid ${group.is_public ? "fa-earth-asia" : "fa-lock"}`}></i> {group.is_public ? "Public" : "Private"}
                        </span>
                        {group.members.length} people · {money(total)} spent
                    </p>
                </div>
            </div>

            {preview ? (
                <div className="mw-callout info">
                    <i className="fa-solid fa-eye"></i>
                    <div>
                        <b>You're previewing a public group</b>
                        <p>Join to add bills and settle up with everyone.</p>
                    </div>
                    <button type="button" className="mw-btn mw-btn-primary" onClick={async () => say(await actions.joinByCode(group.invite_code), `You joined ${group.name}`)}>
                        Join
                    </button>
                </div>
            ) : (
                <div className={`sv-hero ${mine > 0.5 ? "plus" : mine < -0.5 ? "minus" : ""}`}>
                    <small>{mine > 0.5 ? "You're owed" : mine < -0.5 ? "You owe" : "Your balance"}</small>
                    <strong>{Math.abs(mine) < 0.5 ? "All settled" : money(mine)}</strong>
                    <button type="button" className="mw-btn mw-btn-light" onClick={() => setSheet("bill")}>
                        <i className="fa-solid fa-plus"></i> Add a bill
                    </button>
                </div>
            )}

            <div className="sv-cols">
                <section className="mw-card">
                    <header className="mw-card-head"><h3><i className="fa-solid fa-right-left"></i> Settle up</h3></header>
                    {payments.length === 0 ? (
                        <p className="mw-muted">{group.bills.length ? "Everyone is even. Nice." : "Add the first bill and we'll work out who owes whom."}</p>
                    ) : (
                        <ul className="sv-pay-list">
                            {payments.map((p) => (
                                <li key={`${p.from}-${p.to}`}>
                                    <Avatar name={byId[p.from]?.name} you={p.from === group.me?.id} />
                                    <span className="sv-pay-text">
                                        <b>{nameOf(p.from)}</b> {p.from === group.me?.id ? "pay" : "pays"} <b>{nameOf(p.to)}</b>
                                    </span>
                                    <span className="sv-pay-amt">{money(p.amount)}</span>
                                    {canEdit && (
                                        <button
                                            type="button"
                                            className="mw-pill"
                                            onClick={async () => say(await actions.settle({ groupId: group.id, ...p }), "Marked as paid")}
                                        >
                                            Mark paid
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="mw-card">
                    <header className="mw-card-head"><h3><i className="fa-solid fa-user-group"></i> People</h3></header>
                    <ul className="sv-member-list">
                        {group.members.map((m) => {
                            const b = balances[m.id] || 0;
                            const used = group.bills.some((x) => x.paid_by === m.id || x.split_among.includes(m.id));
                            return (
                                <li key={m.id}>
                                    <Avatar name={m.name} you={m.id === group.me?.id} />
                                    <span className="sv-member-name">
                                        <b>{m.id === group.me?.id ? `${m.name} (you)` : m.name}</b>
                                        <small>{m.user_id ? (m.user_id === group.owner_id ? "Owner" : "On Dr. Wallet") : "Added by name"}</small>
                                    </span>
                                    <span className={`sv-member-bal ${b > 0.5 ? "plus" : b < -0.5 ? "minus" : ""}`}>
                                        {Math.abs(b) < 0.5 ? "even" : `${b > 0 ? "+" : "−"}${money(b)}`}
                                    </span>
                                    {group.isOwner && !m.user_id && !used && (
                                        <button type="button" className="sv-x" aria-label={`Remove ${m.name}`} onClick={async () => say(await actions.removeFriend(m.id), `${m.name} removed`)}>
                                            <i className="fa-solid fa-xmark"></i>
                                        </button>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                    {group.isOwner && (
                        <form
                            className="sv-add-friend"
                            onSubmit={async (e) => {
                                e.preventDefault();
                                if (friendName.trim().length < 2) return;
                                const res = say(await actions.addFriend(group.id, friendName), `${friendName.trim()} added`);
                                if (res.ok) setFriendName("");
                            }}
                        >
                            <input placeholder="Add a friend by name" maxLength={40} value={friendName} onChange={(e) => setFriendName(e.target.value)} aria-label="Friend's name" />
                            <button type="submit" className="mw-icon-btn" aria-label="Add friend"><i className="fa-solid fa-plus"></i></button>
                        </form>
                    )}
                </section>
            </div>

            <section className="mw-card">
                <header className="mw-card-head">
                    <h3><i className="fa-solid fa-receipt"></i> Bills</h3>
                    <span className="mw-muted">{group.bills.filter((b) => b.kind !== "settle").length}</span>
                </header>
                {group.bills.length === 0 ? (
                    <p className="mw-muted">No bills yet.</p>
                ) : (
                    <ul className="sv-bill-list">
                        {group.bills.map((b) => {
                            const settle = b.kind === "settle";
                            const cat = detectCategory(b.title);
                            const myPart = group.me ? shareOf(b, group.me.id) : 0;
                            const canDelete = group.isOwner || b.created_by === group.me?.user_id;
                            return (
                                <li key={b.id} className={settle ? "settle" : ""}>
                                    <span className="sv-bill-icon" style={settle ? undefined : { color: cat.color, background: `${cat.color}22` }}>
                                        <i className={`fa-solid ${settle ? "fa-handshake" : cat.icon}`}></i>
                                    </span>
                                    <span className="sv-bill-main">
                                        <b>{settle ? `${nameOf(b.paid_by)} paid ${nameOf(b.split_among[0])}` : b.title}</b>
                                        <small>
                                            {settle ? "Settled up" : `${nameOf(b.paid_by)} paid · split ${b.split_among.length} ways`} · {when(b.created_at)}
                                        </small>
                                    </span>
                                    <span className="sv-bill-amt">
                                        {money(b.amount)}
                                        {!settle && myPart > 0 && <small>your share {money(myPart)}</small>}
                                    </span>
                                    {canEdit && canDelete && (
                                        <button
                                            type="button"
                                            className="sv-x"
                                            aria-label={`Delete ${b.title}`}
                                            onClick={async () => {
                                                if (window.confirm(`Delete "${settle ? "this settle-up" : b.title}"?`)) say(await actions.deleteBill(b.id), "Deleted");
                                            }}
                                        >
                                            <i className="fa-solid fa-trash"></i>
                                        </button>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>

            {!preview && (
                <section className="mw-card sv-settings">
                    <header className="mw-card-head"><h3><i className="fa-solid fa-gear"></i> Group settings</h3></header>
                    <div className="sv-setting">
                        <span>
                            <b>Invite code</b>
                            <small>Share it so friends can join{group.is_public ? "" : " this private group"}</small>
                        </span>
                        <button type="button" className="sv-code" onClick={copyCode}>
                            {group.invite_code} <i className="fa-regular fa-copy"></i>
                        </button>
                    </div>
                    {group.isOwner ? (
                        <>
                            <div className="sv-setting">
                                <span>
                                    <b>Public group</b>
                                    <small>{group.is_public ? "Anyone on Dr. Wallet can see this group" : "Only members can see this group"}</small>
                                </span>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={group.is_public}
                                    aria-label="Public group"
                                    className={`mw-switch${group.is_public ? " on" : ""}`}
                                    onClick={async () => say(await actions.setPublic(group.id, !group.is_public), group.is_public ? "Group is now private" : "Group is now public")}
                                >
                                    <span></span>
                                </button>
                            </div>
                            <div className="sv-setting">
                                <span>
                                    <b>Delete group</b>
                                    <small>Removes it and all its bills for everyone</small>
                                </span>
                                <button
                                    type="button"
                                    className="mw-btn mw-btn-danger"
                                    onClick={async () => {
                                        if (!window.confirm(`Delete "${group.name}" for everyone? This can't be undone.`)) return;
                                        const res = say(await actions.deleteGroup(group.id), "Group deleted");
                                        if (res.ok) onBack();
                                    }}
                                >
                                    Delete
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="sv-setting">
                            <span>
                                <b>Leave group</b>
                                <small>Your past bills stay, under your name</small>
                            </span>
                            <button
                                type="button"
                                className="mw-btn mw-btn-danger"
                                onClick={async () => {
                                    if (!window.confirm(`Leave "${group.name}"?`)) return;
                                    const res = say(await actions.leaveGroup(group.id), "You left the group");
                                    if (res.ok) onBack();
                                }}
                            >
                                Leave
                            </button>
                        </div>
                    )}
                </section>
            )}

            {sheet === "bill" && (
                <AddBillSheet
                    group={group}
                    onLogShare={onLogShare}
                    onClose={() => setSheet(null)}
                    onAdd={async (bill) => say(await actions.addBill(bill), "Bill added")}
                />
            )}
        </div>
    );
}

/* ---------------- list + shell ---------------- */

function GroupRow({ group, active, onOpen, preview }) {
    const bal = group.me ? computeBalances(group.members, group.bills)[group.me.id] || 0 : 0;
    return (
        <button type="button" className={`sv-group-row${active ? " active" : ""}`} onClick={onOpen}>
            <span className="sv-group-icon"><i className={`fa-solid ${group.icon}`}></i></span>
            <span className="sv-group-main">
                <b>{group.name}</b>
                <small>
                    <i className={`fa-solid ${group.is_public ? "fa-earth-asia" : "fa-lock"}`}></i> {group.members.length} people
                    {preview && ` · ${money(groupTotal(group.bills))} spent`}
                </small>
            </span>
            {preview ? <span className="sv-bal">View</span> : <BalanceLine value={bal} />}
        </button>
    );
}

export default function SplitView({ userId, onLogShare }) {
    const [state, actions] = useSplit(userId);
    const { showToast } = useToast();
    const [openId, setOpenId] = useState(null);
    const [sheet, setSheet] = useState(null); // "create" | "join"

    const open = state.groups.find((g) => g.id === openId) || state.discover.find((g) => g.id === openId) || null;
    const isPreview = Boolean(open && !open.me && !open.isOwner);
    const owedToMe = state.groups.reduce((s, g) => {
        const v = g.me ? computeBalances(g.members, g.bills)[g.me.id] || 0 : 0;
        return s + v;
    }, 0);

    return (
        <div className={`sv${open ? " has-open" : ""}`}>
            <aside className="sv-list">
                <div className="sv-list-head">
                    <div>
                        <h1>Split</h1>
                        <p>
                            {state.groups.length === 0
                                ? "Share costs with roommates and friends."
                                : Math.abs(owedToMe) < 0.5
                                  ? "You're all settled up"
                                  : owedToMe > 0
                                    ? `Overall you're owed ${money(owedToMe)}`
                                    : `Overall you owe ${money(owedToMe)}`}
                        </p>
                    </div>
                </div>
                <div className="sv-list-actions">
                    <button type="button" className="mw-btn mw-btn-primary" onClick={() => setSheet("create")}>
                        <i className="fa-solid fa-plus"></i> New group
                    </button>
                    <button type="button" className="mw-btn mw-btn-ghost" onClick={() => setSheet("join")}>
                        <i className="fa-solid fa-ticket"></i> Join with code
                    </button>
                </div>

                {state.error && <p className="mw-callout warn sv-error"><i className="fa-solid fa-triangle-exclamation"></i> <span>{state.error}</span></p>}

                <h4 className="sv-section">Your groups</h4>
                {state.loading ? (
                    <div className="sv-skeleton" aria-label="Loading groups"><span></span><span></span></div>
                ) : state.groups.length === 0 ? (
                    <p className="mw-muted sv-pad">No groups yet. Make one for your room or your next trip.</p>
                ) : (
                    state.groups.map((g) => <GroupRow key={g.id} group={g} active={g.id === openId} onOpen={() => setOpenId(g.id)} />)
                )}

                {state.discover.length > 0 && (
                    <>
                        <h4 className="sv-section">Public groups <small>anyone can look</small></h4>
                        {state.discover.map((g) => <GroupRow key={g.id} group={g} preview active={g.id === openId} onOpen={() => setOpenId(g.id)} />)}
                    </>
                )}
            </aside>

            <div className="sv-main">
                {open ? (
                    <GroupDetail key={open.id} group={open} actions={actions} preview={isPreview} onBack={() => setOpenId(null)} onLogShare={onLogShare} />
                ) : (
                    <div className="sv-placeholder">
                        <span><i className="fa-solid fa-people-arrows"></i></span>
                        <h3>Pick a group</h3>
                        <p>Bills are split equally. Dr. Wallet works out the fewest payments to settle everyone up.</p>
                    </div>
                )}
            </div>

            {sheet === "create" && (
                <CreateGroupSheet
                    onClose={() => setSheet(null)}
                    onCreate={async (g) => {
                        const res = await actions.createGroup(g);
                        if (res.ok) {
                            showToast(`${g.name.trim()} created`, "success");
                            setOpenId(res.data.id);
                        }
                        return res;
                    }}
                />
            )}
            {sheet === "join" && (
                <JoinSheet
                    onClose={() => setSheet(null)}
                    onJoin={async (code) => {
                        const res = await actions.joinByCode(code);
                        if (res.ok) {
                            showToast("You joined the group", "success");
                            setOpenId(res.data);
                        }
                        return res;
                    }}
                />
            )}
        </div>
    );
}
