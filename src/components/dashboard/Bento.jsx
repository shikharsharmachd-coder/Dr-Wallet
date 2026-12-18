import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import FlipCard from "../FlipCard.jsx";
import SavingsPanel from "../goals/SavingsPanel.jsx";
import { useSplit } from "../../hooks/useSplit.js";
import { useToast } from "../../context/ToastContext.jsx";
import { CATEGORY_MAP } from "../../data/categories.js";
import { totalSaved } from "../../utils/goals.js";
import { computeBalances } from "../../utils/split.js";
import {
    computeCategoryBreakdown,
    computeInsight,
    computeWeeklySeries,
    detectCategory,
    fixedCostDueCopy,
    formatDateInput,
    getCurrentMonthKey,
    getHotItems,
    getMonthExpenses,
    inr,
    styleForCategory,
    sumAmounts,
} from "../../utils/dashboard.js";

/*==========================================
  LAPTOP DASHBOARD PIECES (ax- / bx-)
  Pastel cards with big shapes, a quick-add bar,
  recent spends + details, and a spending calendar.
==========================================*/

const money = (n) => `₹${inr(Math.round(n))}`;
const timeOf = (iso) => new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });
const time12 = (iso) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

function Stat({ value, label, strong }) {
    return (
        <div className={`bx-stat${strong ? " strong" : ""}`}>
            <b>{value}</b>
            <small>{label}</small>
        </div>
    );
}

/* ---------------- quick-add bar ---------------- */

/** Most-used categories first, so the chips match how this student spends. */
function topCategories(expenses, n = 4) {
    const counts = {};
    expenses.forEach((e) => (counts[e.category] = (counts[e.category] || 0) + 1));
    const used = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    const names = [...new Set([...used, "Food & Mess", "Transport", "Snacks", "Coffee & Tea"])];
    return names.map((name) => CATEGORY_MAP.find((c) => c.name === name)).filter(Boolean).slice(0, n);
}

export function QuickBar({ expenses, onAdd }) {
    const { showToast } = useToast();
    const [item, setItem] = useState("");
    const [amount, setAmount] = useState("");
    const [picked, setPicked] = useState(null); // category chosen by hand
    const itemRef = useRef(null);
    const chips = useMemo(() => topCategories(expenses), [expenses]);
    const detected = item.trim().length >= 2 ? detectCategory(item) : null;
    const active = picked || detected;
    const shown = active && !chips.some((c) => c.name === active.name) ? [active, ...chips.slice(0, 3)] : chips;

    const submit = (e) => {
        e.preventDefault();
        const n = Number(amount);
        if (item.trim().length < 2) {
            showToast("Tell us what you bought first", "error");
            return itemRef.current?.focus();
        }
        if (!n || n <= 0) return showToast("Enter the amount", "error");
        onAdd(item.trim(), n, { category: picked });
        setItem("");
        setAmount("");
        setPicked(null);
        itemRef.current?.focus();
    };

    return (
        <form className="bx-quick" onSubmit={submit} noValidate id="quickadd">
            <span className="bx-quick-icon"><i className="fa-solid fa-plus"></i></span>
            <div className="bx-quick-box">
                <input
                    ref={itemRef}
                    id="itemInput"
                    className="bx-quick-item"
                    placeholder="Add a spend: chai, auto, recharge…"
                    autoComplete="off"
                    aria-label="What did you buy"
                    value={item}
                    onChange={(e) => setItem(e.target.value)}
                />
                <span className="bx-quick-rs">₹</span>
                <input
                    className="bx-quick-amt"
                    type="number"
                    inputMode="decimal"
                    min="1"
                    placeholder="0"
                    aria-label="Amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                />
                <span className="bx-quick-in">In:</span>
                <div className="bx-quick-chips" role="radiogroup" aria-label="Category">
                    {shown.map((c) => (
                        <button
                            type="button"
                            key={c.name}
                            role="radio"
                            aria-checked={active?.name === c.name}
                            className={active?.name === c.name ? "on" : ""}
                            onClick={() => setPicked(picked?.name === c.name ? null : c)}
                        >
                            {c.name}
                        </button>
                    ))}
                </div>
            </div>
            <button type="submit" className="bx-black-btn">Add</button>
        </form>
    );
}

/* ---------------- yellow: safe to spend <-> savings ---------------- */

export function BudgetCard({ data, stats, onEditBudget, savings }) {
    const [flipped, setFlipped] = useState(false);
    const used = stats.budget > 0 ? Math.min(100, ((stats.totalSpent + stats.fixedCosts) / stats.budget) * 100) : 0;
    const saved = totalSaved(data.goals);

    const front = (
        <section className={`bx-card bx-yellow${used >= 100 ? " over" : ""}`}>
            <span className="bx-shape bx-shape-cross" aria-hidden="true"></span>
            <header className="bx-card-head">
                <h3>Safe to spend:</h3>
                <div className="bx-head-btns">
                    <button type="button" className="bx-pill" onClick={() => setFlipped(true)}>
                        <i className="fa-solid fa-piggy-bank"></i> {saved ? money(saved) : "Savings"}
                    </button>
                    {data.budget && (
                        <button type="button" className="bx-round" onClick={() => onEditBudget(stats.budget)} aria-label="Edit budget">
                            <i className="fa-solid fa-pen"></i>
                        </button>
                    )}
                </div>
            </header>
            {data.budget ? (
                <>
                    <div className="bx-big">{money(Math.floor(stats.avgPerDayRemaining))}<small> today</small></div>
                    <p className="bx-note">
                        {stats.remaining < 0 ? `${money(-stats.remaining)} over budget` : `${money(stats.remaining)} left for ${stats.daysLeft} day${stats.daysLeft === 1 ? "" : "s"}`}
                    </p>
                    <div className="bx-meter" role="progressbar" aria-valuenow={Math.round(used)} aria-valuemin="0" aria-valuemax="100" aria-label="Budget used">
                        <span style={{ width: `${used}%` }}></span>
                    </div>
                    <div className="bx-stats">
                        <Stat value={money(stats.budget)} label="BUDGET" strong />
                        <Stat value={money(stats.totalSpent)} label="SPENT" />
                        <Stat value={money(stats.fixedCosts)} label="ESSENTIALS" />
                    </div>
                </>
            ) : (
                <div className="bx-empty">
                    <p>Tell Dr. Wallet how much you have this month and see what's safe to spend each day.</p>
                    <button type="button" className="bx-black-btn" onClick={() => onEditBudget()}>Set budget</button>
                </div>
            )}
        </section>
    );

    return (
        <FlipCard
            className="bx-flip"
            flipped={flipped}
            label={flipped ? "Savings" : "Budget"}
            front={front}
            back={
                <section className="bx-card bx-olive bx-savings">
                    <SavingsPanel goals={data.goals} checkins={data.checkins} {...savings} onFlipBack={() => setFlipped(false)} />
                </section>
            }
        />
    );
}

/* ---------------- pink: week line chart <-> category pie ---------------- */

/** A smooth line through the points (Catmull-Rom turned into curves). */
function smoothPath(pts) {
    if (pts.length < 2) return "";
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i += 1) {
        const p0 = pts[i - 1] || pts[i];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[i + 2] || p2;
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
    }
    return d;
}

function WeekLine({ week }) {
    const W = 420;
    const H = 130;
    const max = Math.max(...week.map((d) => d.total), 1);
    const pts = week.map((d, i) => [20 + (i * (W - 40)) / (week.length - 1), 12 + (H - 24) * (1 - d.total / max)]);
    const last = pts[pts.length - 1];
    return (
        <div className="bx-line">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Spending over the last 7 days">
                <path d={smoothPath(pts)} className="bx-line-path" />
                <line x1={last[0]} x2={last[0]} y1={last[1]} y2={H} className="bx-line-dash" />
                <circle cx={last[0]} cy={last[1]} r="5" className="bx-line-dot" />
            </svg>
            <div className="bx-line-labels">
                {week.map((d) => (
                    <span key={d.label} className={d.label === "Today" ? "today" : ""} title={`${d.label}: ${money(d.total)}`}>
                        {d.label === "Today" ? "Today" : d.label.slice(0, 3)}
                    </span>
                ))}
            </div>
        </div>
    );
}

function Donut({ cats, total }) {
    const r = 54;
    const c = 2 * Math.PI * r;
    let offset = 0;
    return (
        <svg viewBox="0 0 140 140" className="bx-donut" role="img" aria-label="Spending by category">
            <circle cx="70" cy="70" r={r} className="bx-donut-bg" />
            <g transform="rotate(-90 70 70)">
                {cats.map((cat, i) => {
                    const len = (cat.pct / 100) * c;
                    const el = <circle key={cat.name} cx="70" cy="70" r={r} className={`bx-donut-seg s${i}`} strokeDasharray={`${Math.max(len - 2, 0.1)} ${c}`} strokeDashoffset={-offset} />;
                    offset += len;
                    return el;
                })}
            </g>
            <text x="70" y="68" className="bx-donut-total">{money(total)}</text>
            <text x="70" y="86" className="bx-donut-label">this month</text>
        </svg>
    );
}

export function WeekCard({ expenses }) {
    const [flipped, setFlipped] = useState(false);
    const week = computeWeeklySeries(expenses);
    const weekTotal = week.reduce((s, d) => s + d.total, 0);
    const biggest = week.reduce((a, b) => (b.total > a.total ? b : a), week[0]);
    const monthKey = getCurrentMonthKey();
    const cats = computeCategoryBreakdown(expenses, monthKey);
    const monthTotal = cats.reduce((s, c) => s + c.total, 0);
    const insight = computeInsight(expenses, monthKey);

    const switcher = (
        <div className="bx-switch" role="tablist" aria-label="Chart">
            <button type="button" role="tab" aria-selected={!flipped} className={!flipped ? "on" : ""} onClick={() => setFlipped(false)}>Week</button>
            <button type="button" role="tab" aria-selected={flipped} className={flipped ? "on" : ""} onClick={() => setFlipped(true)}>Categories</button>
        </div>
    );

    return (
        <FlipCard
            className="bx-flip"
            flipped={flipped}
            label={flipped ? "Categories" : "This week"}
            front={
                <section className="bx-card bx-pink">
                    <span className="bx-shape bx-shape-heart" aria-hidden="true"><i className="fa-solid fa-heart"></i></span>
                    <header className="bx-card-head">
                        <h3>This week:</h3>
                        {switcher}
                    </header>
                    <div className="bx-stats">
                        <Stat value={money(weekTotal)} label="TOTAL" strong />
                        <Stat value={money(weekTotal / 7)} label="DAILY AVG" />
                        <Stat value={money(biggest.total)} label={`MOST · ${biggest.label.toUpperCase().slice(0, 5)}`} />
                    </div>
                    <WeekLine week={week} />
                    <p className="bx-foot-note">
                        <i className={`fa-solid ${insight.trend === "down" ? "fa-arrow-trend-down" : insight.trend === "up" ? "fa-arrow-trend-up" : "fa-lightbulb"}`}></i> {insight.headline}
                    </p>
                </section>
            }
            back={
                <section className="bx-card bx-pink">
                    <header className="bx-card-head">
                        <h3>Where it went:</h3>
                        {switcher}
                    </header>
                    {cats.length === 0 ? (
                        <p className="bx-note">Add a few spends to see your categories.</p>
                    ) : (
                        <div className="bx-pie">
                            <Donut cats={cats} total={monthTotal} />
                            <ul>
                                {cats.map((c, i) => (
                                    <li key={c.name}>
                                        <span className={`bx-dot s${i}`}></span>
                                        <span className="bx-pie-name">{c.name}</span>
                                        <b>{money(c.total)}</b>
                                        <small>{Math.round(c.pct)}%</small>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </section>
            }
        />
    );
}

/* ---------------- green: essentials ---------------- */

export function EssentialsCard({ fixedCosts, onAdd, onManage, onTogglePaid }) {
    const monthKey = getCurrentMonthKey();
    const total = sumAmounts(fixedCosts);
    const unpaid = fixedCosts.filter((c) => c.paidMonth !== monthKey).sort((a, b) => a.dueDay - b.dueDay);
    const next = unpaid[0];

    return (
        <section className="bx-card bx-green">
            <span className="bx-shape bx-shape-tri" aria-hidden="true"></span>
            <header className="bx-card-head">
                <h3>Essentials:</h3>
                <div className="bx-head-btns">
                    {fixedCosts.length > 0 && <button type="button" className="bx-pill" onClick={onManage}>Manage</button>}
                    <button type="button" className="bx-round" onClick={onAdd} aria-label="Add monthly essential"><i className="fa-solid fa-plus"></i></button>
                </div>
            </header>
            <div className="bx-stats">
                <Stat value={money(total)} label="SET ASIDE" strong />
                <Stat value={fixedCosts.length - unpaid.length} label="PAID" />
                <Stat value={unpaid.length} label="DUE" />
            </div>
            {fixedCosts.length === 0 ? (
                <p className="bx-note">Add rent or a mess fee so it's kept aside first.</p>
            ) : next ? (
                <div className="bx-next">
                    <span>
                        <b>{next.name} · {money(next.amount)}</b>
                        <small>{fixedCostDueCopy(next, monthKey)}</small>
                    </span>
                    <button type="button" className="bx-black-btn sm" onClick={() => onTogglePaid(next.id)}>Mark paid</button>
                </div>
            ) : (
                <p className="bx-note"><i className="fa-solid fa-circle-check"></i> All paid this month</p>
            )}
        </section>
    );
}

/* ---------------- blue: split ---------------- */

export function SplitCard({ userId }) {
    const [state] = useSplit(userId);
    let owed = 0;
    let owe = 0;
    state.groups.forEach((g) => {
        const v = g.me ? computeBalances(g.members, g.bills)[g.me.id] || 0 : 0;
        if (v > 0) owed += v;
        else owe -= v;
    });

    return (
        <Link to="/split" className="bx-card bx-blue bx-link-card">
            <span className="bx-shape bx-shape-star" aria-hidden="true"></span>
            <header className="bx-card-head">
                <h3>Split with friends:</h3>
                <span className="bx-round"><i className="fa-solid fa-arrow-right"></i></span>
            </header>
            <div className="bx-stats">
                <Stat value={money(owed)} label="OWED TO YOU" strong />
                <Stat value={money(owe)} label="YOU OWE" />
                <Stat value={state.groups.length} label="GROUPS" />
            </div>
            <p className="bx-note">
                {state.groups.length ? state.groups.slice(0, 3).map((g) => g.name).join(" · ") : "Room, trip or mess: split bills and settle up"}
            </p>
        </Link>
    );
}

/* ---------------- recent spends + details ---------------- */

const RANGES = [
    { id: "today", label: "Today" },
    { id: "week", label: "This week" },
    { id: "month", label: "This month" },
];

export function RecentSpends({ expenses, onEdit, onDelete, onAgain }) {
    const [range, setRange] = useState("week");
    const [openId, setOpenId] = useState(null);
    const today = formatDateInput(new Date());
    const weekAgo = formatDateInput(new Date(Date.now() - 6 * 864e5));
    const list = [...expenses]
        .filter((e) => {
            const d = formatDateInput(e.date);
            if (range === "today") return d === today;
            if (range === "week") return d >= weekAgo;
            return d.slice(0, 7) === getCurrentMonthKey();
        })
        .sort((a, b) => new Date(b.date) - new Date(a.date));
    const shown = list.slice(0, 6);
    const selected = list.find((e) => e.id === openId) || shown[0];
    const same = selected ? expenses.filter((e) => (e.canonicalKey || e.item.toLowerCase()) === (selected.canonicalKey || selected.item.toLowerCase())) : [];
    const sameMonth = getMonthExpenses(same);
    const hot = getHotItems(expenses).slice(0, 4);

    return (
        <div className="bx-recent">
            <div className="bx-recent-list">
                <header className="bx-section-head">
                    <h2>Recent spends</h2>
                    <label className="bx-select">
                        <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Time range">
                            {RANGES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                        </select>
                        <i className="fa-solid fa-chevron-down"></i>
                    </label>
                </header>
                {shown.length === 0 ? (
                    <p className="bx-row bx-row-empty">No spends {range === "today" ? "today" : range === "week" ? "this week" : "this month"} yet.</p>
                ) : (
                    shown.map((e) => {
                        const s = styleForCategory(e.category);
                        const on = selected?.id === e.id;
                        return (
                            <button type="button" key={e.id} className={`bx-row${on ? " on" : ""}`} onClick={() => setOpenId(e.id)}>
                                <span className="bx-row-icon" style={{ color: e.color || s.color }}><i className={`fa-solid ${e.icon || s.icon}`}></i></span>
                                <span className="bx-row-main">
                                    <b>{e.item}</b>
                                    <small>{e.category}</small>
                                </span>
                                <span className="bx-time">{formatDateInput(e.date) === today ? time12(e.date) : new Date(e.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                                <span className="bx-row-amt">−{money(e.amount)}</span>
                            </button>
                        );
                    })
                )}
            </div>

            <div className="bx-recent-detail">
                <header className="bx-section-head"><h2>Spend details</h2></header>
                {selected ? (
                    <section className="bx-card bx-pink bx-detail">
                        <div className="bx-detail-top">
                            <span>
                                <b className="bx-detail-name">{selected.item}</b>
                                <small>{new Date(selected.date).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} · {time12(selected.date)}</small>
                            </span>
                            <span className="bx-tag-dark">{money(selected.amount)}</span>
                        </div>
                        <div className="bx-tags">
                            <span>{selected.category}</span>
                            <span>{same.length}× in total</span>
                            {sameMonth.length > 1 && <span>{sameMonth.length}× this month</span>}
                        </div>
                        <dl className="bx-dl">
                            <dt>This month</dt>
                            <dd>{money(sumAmounts(sameMonth))} on {selected.item.toLowerCase()}</dd>
                            <dt>Average</dt>
                            <dd>{money(sumAmounts(same) / Math.max(same.length, 1))} each time</dd>
                            <dt>Tip</dt>
                            <dd>{sameMonth.length >= 4 ? `Cutting this in half would save about ${money(sumAmounts(sameMonth) / 2)} a month.` : "Log it again in one tap with Buy again."}</dd>
                        </dl>
                        <div className="bx-detail-actions">
                            <button type="button" className="bx-black-btn sm" onClick={() => onAgain(selected.item, selected.amount)}>
                                <i className="fa-solid fa-rotate-right"></i> Buy again
                            </button>
                            <button type="button" className="bx-pill" onClick={() => onEdit(selected.id)}><i className="fa-solid fa-pen"></i> Edit</button>
                            <button type="button" className="bx-pill" onClick={() => onDelete(selected.id)}><i className="fa-solid fa-trash"></i> Delete</button>
                        </div>
                    </section>
                ) : (
                    <section className="bx-card bx-pink bx-detail">
                        <p className="bx-note">Your spends show up here. Try typing "chai 15" in the bar above.</p>
                    </section>
                )}
                {hot.length > 0 && (
                    <div className="bx-hot">
                        <span><i className="fa-solid fa-fire"></i> Usual buys:</span>
                        {hot.map((h) => (
                            <button type="button" key={h.canonicalKey} onClick={() => onAgain(h.item, h.lastAmount)}>
                                {h.item} {money(h.lastAmount)} <i className="fa-solid fa-plus"></i>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

/* ---------------- calendar + day timeline ---------------- */

/** ISO week number (weeks start on Monday). */
function isoWeek(d) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return Math.ceil(((t - y) / 864e5 + 1) / 7);
}

export function SpendCalendar({ expenses, onAddClick, onExport }) {
    const now = new Date();
    const [view, setView] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
    const [selected, setSelected] = useState(() => formatDateInput(now));
    const todayKey = formatDateInput(now);

    const totals = useMemo(() => {
        const map = {};
        expenses.forEach((e) => {
            const k = formatDateInput(e.date);
            map[k] = (map[k] || 0) + Number(e.amount);
        });
        return map;
    }, [expenses]);

    const year = view.getFullYear();
    const month = view.getMonth();
    const first = new Date(year, month, 1);
    const lead = (first.getDay() + 6) % 7; // Monday first
    const days = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < lead; i += 1) cells.push(null);
    for (let d = 1; d <= days; d += 1) cells.push(new Date(year, month, d));
    while (cells.length % 7) cells.push(null);
    const weeks = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    const monthMax = Math.max(1, ...cells.filter(Boolean).map((d) => totals[formatDateInput(d)] || 0));

    const dayList = expenses.filter((e) => formatDateInput(e.date) === selected).sort((a, b) => new Date(a.date) - new Date(b.date));
    const isToday = selected === todayKey;
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const nowIndex = isToday ? dayList.findIndex((e) => { const d = new Date(e.date); return d.getHours() * 60 + d.getMinutes() > nowMinutes; }) : -1;
    const selectedDate = new Date(`${selected}T12:00:00`);
    const nowLine = (
        <li className="bx-now" key="now">
            <span className="bx-now-pill">{timeOf(now.toISOString())}</span>
            <span className="bx-now-line"></span>
        </li>
    );

    return (
        <aside className="bx-rail">
            <div className="bx-cal-head">
                <button type="button" className="bx-arrow" onClick={() => setView(new Date(year, month - 1, 1))} aria-label="Previous month"><i className="fa-solid fa-arrow-left"></i></button>
                <span className="bx-month-pill">{view.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</span>
                <button type="button" className="bx-arrow" onClick={() => setView(new Date(year, month + 1, 1))} aria-label="Next month"><i className="fa-solid fa-arrow-right"></i></button>
            </div>

            <table className="bx-cal" aria-label="Spending calendar">
                <thead>
                    <tr>{["MO", "TU", "WE", "TH", "FR", "SA", "SU"].map((d) => <th key={d}><span>{d}</span></th>)}<th aria-hidden="true"></th></tr>
                </thead>
                <tbody>
                    {weeks.map((w, i) => {
                        const firstDay = w.find(Boolean);
                        const thisWeek = w.some((d) => d && formatDateInput(d) === todayKey);
                        return (
                            <tr key={i}>
                                {w.map((d, j) => {
                                    if (!d) return <td key={j}></td>;
                                    const k = formatDateInput(d);
                                    const spent = totals[k] || 0;
                                    const heat = spent ? Math.min(3, Math.ceil((spent / monthMax) * 3)) : 0;
                                    const cls = ["bx-day", heat && `heat${heat}`, k === todayKey && "today", k === selected && "sel", j > 4 && "weekend", k > todayKey && "future"].filter(Boolean).join(" ");
                                    return (
                                        <td key={j}>
                                            <button type="button" className={cls} onClick={() => setSelected(k)} aria-pressed={k === selected} aria-label={`${d.toDateString()}${spent ? `, spent ${money(spent)}` : ""}`}>
                                                {d.getDate()}
                                            </button>
                                        </td>
                                    );
                                })}
                                <td><span className={`bx-week${thisWeek ? " now" : ""}`}>W{isoWeek(firstDay)}</span></td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            <div className="bx-rail-actions">
                <button type="button" className="bx-black-btn grow" onClick={onAddClick}><i className="fa-solid fa-plus"></i> Add a spend</button>
                <button type="button" className="bx-round lg" onClick={() => setSelected(todayKey)} aria-label="Back to today"><i className="fa-solid fa-calendar-day"></i></button>
                <button type="button" className="bx-round lg" onClick={onExport} aria-label="Export this month as CSV"><i className="fa-solid fa-file-arrow-down"></i></button>
            </div>

            <div className="bx-day-head">
                <h3>{selectedDate.toLocaleDateString("en-IN", { month: "short", day: "numeric" })}</h3>
                <span>{isToday ? "Today's spends" : selectedDate.toLocaleDateString("en-IN", { weekday: "long" })}</span>
                <span className="bx-day-total">{money(sumAmounts(dayList))}</span>
            </div>

            <ol className="bx-timeline">
                {dayList.length === 0 && (
                    <>
                        {isToday && nowLine}
                        <li className="bx-tl-empty">{isToday ? "Nothing spent yet today. Nice." : "No spends on this day."}</li>
                    </>
                )}
                {dayList.map((e, i) => {
                    const s = styleForCategory(e.category);
                    const past = isToday && (nowIndex === -1 || i < nowIndex);
                    return [
                        i === nowIndex ? nowLine : null,
                        <li key={e.id} className={`bx-tl-item${past ? " past" : ""}`}>
                            <span className="bx-tl-time">{timeOf(e.date)}</span>
                            <div className="bx-tl-card">
                                <span className="bx-tl-icon" style={{ color: e.color || s.color }}><i className={`fa-solid ${e.icon || s.icon}`}></i></span>
                                <span className="bx-tl-main">
                                    <b>{e.item}</b>
                                    <small>{e.category}</small>
                                </span>
                                <b className="bx-tl-amt">{money(e.amount)}</b>
                            </div>
                        </li>,
                    ];
                })}
                {isToday && dayList.length > 0 && nowIndex === -1 && nowLine}
            </ol>
        </aside>
    );
}
