import { useState } from "react";
import { checkInDue, goalProgress, totalSaved } from "../../utils/goals.js";
import { formatMonthLabel, getCurrentMonthKey, inr } from "../../utils/dashboard.js";

/*==========================================
  SAVINGS: the back of the budget card.
  Goals are rings; tap one to drop money in.
  New goals start from one-tap "dream" ideas.
==========================================*/

export const DREAMS = [
    { name: "New phone", target: 15000, icon: "fa-mobile-screen" },
    { name: "Goa trip", target: 8000, icon: "fa-umbrella-beach" },
    { name: "Laptop", target: 50000, icon: "fa-laptop" },
    { name: "Concert tickets", target: 3000, icon: "fa-music" },
    { name: "New sneakers", target: 4000, icon: "fa-shoe-prints" },
    { name: "Headphones", target: 2500, icon: "fa-headphones" },
    { name: "Bike", target: 80000, icon: "fa-motorcycle" },
    { name: "Emergency fund", target: 5000, icon: "fa-shield-heart" },
];

const short = (n) => (n >= 100000 ? `${Math.round(n / 1000) / 100}L` : n >= 1000 ? `${Math.round(n / 100) / 10}k` : `${n}`);

function Ring({ pct, done, children }) {
    const r = 30;
    const c = 2 * Math.PI * r;
    return (
        <span className={`svp-ring${done ? " done" : ""}`}>
            <svg viewBox="0 0 72 72" aria-hidden="true">
                <circle cx="36" cy="36" r={r} className="svp-ring-bg" />
                <circle cx="36" cy="36" r={r} className="svp-ring-fg" strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100} />
            </svg>
            <span className="svp-ring-icon">{children}</span>
        </span>
    );
}

export default function SavingsPanel({ goals, checkins, onCreateGoal, onMoney, onWithdraw, onEditGoal, onCustomGoal, onCheckIn, onFlipBack }) {
    const [selected, setSelected] = useState(null); // goal id, or "new"
    const [custom, setCustom] = useState("");
    const due = checkInDue(checkins);
    const last = checkins[0];
    const saved = totalSaved(goals);
    const goal = goals.find((g) => g.id === selected);
    const p = goal ? goalProgress(goal) : null;
    const taken = new Set(goals.map((g) => g.name.toLowerCase()));
    const ideas = DREAMS.filter((d) => !taken.has(d.name.toLowerCase()));

    const drop = (amount) => {
        if (!goal || !amount || amount <= 0) return;
        onMoney(goal.id, amount);
        setCustom("");
    };

    return (
        <div className="svp">
            <div className="svp-top">
                <div>
                    <span className="svp-eyebrow"><i className="fa-solid fa-piggy-bank"></i> Your savings</span>
                    <div className="svp-total">₹{inr(saved)}</div>
                    <p className="svp-sub">
                        {goals.length === 0
                            ? "Pick a dream below and start putting money aside"
                            : `saved across ${goals.length} goal${goals.length === 1 ? "" : "s"}`}
                        {last && last.untracked > 0 && <> · ₹{inr(Math.round(last.untracked))} went untracked in {formatMonthLabel(last.id).split(" ")[0]}</>}
                    </p>
                </div>
                <button type="button" className="svp-flip-btn" onClick={onFlipBack}>
                    <i className="fa-solid fa-rotate"></i> Budget
                </button>
            </div>

            <div className="svp-rings" role="list">
                {goals.map((g) => {
                    const gp = goalProgress(g);
                    return (
                        <button
                            type="button"
                            role="listitem"
                            key={g.id}
                            className={`svp-goal${selected === g.id ? " on" : ""}`}
                            onClick={() => setSelected(selected === g.id ? null : g.id)}
                            aria-label={`${g.name}: ₹${inr(g.saved)} of ₹${inr(g.target)}`}
                        >
                            <Ring pct={gp.pct} done={gp.done}>
                                <i className={`fa-solid ${gp.done ? "fa-trophy" : g.icon}`}></i>
                            </Ring>
                            <b>{g.name}</b>
                            <small>{gp.done ? "Done!" : `₹${short(g.saved)} / ₹${short(g.target)}`}</small>
                        </button>
                    );
                })}
                <button type="button" role="listitem" className={`svp-goal svp-new${selected === "new" ? " on" : ""}`} onClick={() => setSelected(selected === "new" ? null : "new")}>
                    <span className="svp-ring"><span className="svp-ring-icon"><i className="fa-solid fa-plus"></i></span></span>
                    <b>New dream</b>
                    <small>tap to pick</small>
                </button>
            </div>

            {goal && (
                <div className="svp-tray" key={goal.id}>
                    <div className="svp-tray-head">
                        <span>
                            <b>{goal.name}</b> · {p.done ? "goal reached" : `₹${inr(p.left)} to go (${Math.round(p.pct)}%)`}
                        </span>
                        <span className="svp-links">
                            {goal.saved > 0 && <button type="button" className="svp-link" onClick={() => onWithdraw(goal)}>Take out</button>}
                            <button type="button" className="svp-link" onClick={() => onEditGoal(goal)}>Edit</button>
                        </span>
                    </div>
                    <div className="svp-tray-row">
                        {[100, 500, 1000].map((n) => (
                            <button type="button" key={n} className="svp-chip" onClick={() => drop(n)}>+₹{inr(n)}</button>
                        ))}
                        <form
                            className="svp-custom"
                            onSubmit={(e) => {
                                e.preventDefault();
                                drop(Number(custom));
                            }}
                        >
                            <input type="number" inputMode="numeric" min="1" placeholder="₹ other" aria-label="Other amount" value={custom} onChange={(e) => setCustom(e.target.value)} />
                            <button type="submit" aria-label="Add amount"><i className="fa-solid fa-arrow-right"></i></button>
                        </form>
                    </div>
                </div>
            )}

            {selected === "new" && (
                <div className="svp-tray">
                    <div className="svp-tray-head"><span><b>What's the dream?</b> Tap one to start saving</span></div>
                    <div className="svp-ideas">
                        {ideas.slice(0, 6).map((d) => (
                            <button
                                type="button"
                                key={d.name}
                                className="svp-idea"
                                onClick={() => {
                                    const id = onCreateGoal(d);
                                    setSelected(id || null);
                                }}
                            >
                                <i className={`fa-solid ${d.icon}`}></i>
                                <span><b>{d.name}</b><small>₹{inr(d.target)}</small></span>
                            </button>
                        ))}
                        <button type="button" className="svp-idea svp-idea-own" onClick={() => { setSelected(null); onCustomGoal(); }}>
                            <i className="fa-solid fa-wand-magic-sparkles"></i>
                            <span><b>Something else</b><small>your own goal</small></span>
                        </button>
                    </div>
                </div>
            )}

            <button type="button" className={`svp-checkin${due ? " due" : ""}`} onClick={() => onCheckIn(due || getCurrentMonthKey())}>
                <i className="fa-solid fa-calendar-check"></i>
                <span>
                    <b>{due ? `Time to close ${formatMonthLabel(due).split(" ")[0]}` : "Month-end check-in"}</b>
                    <small>Match your real balance, save what's left</small>
                </span>
                <i className="fa-solid fa-chevron-right"></i>
            </button>
        </div>
    );
}
