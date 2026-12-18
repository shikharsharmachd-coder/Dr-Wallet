import { useState } from "react";
import { Link } from "react-router-dom";
import FlipCard from "../FlipCard.jsx";
import SavingsPanel from "../goals/SavingsPanel.jsx";
import { totalSaved } from "../../utils/goals.js";
import { useSplit } from "../../hooks/useSplit.js";
import { computeBalances } from "../../utils/split.js";
import {
    computeCategoryBreakdown,
    computeInsight,
    computeWeeklySeries,
    fixedCostDueCopy,
    getCurrentMonthKey,
    inr,
    styleForCategory,
} from "../../utils/dashboard.js";

/*==========================================
  Laptop dashboard building blocks (the phone has its own versions).
==========================================*/

/**
 * The one number that matters: what you can spend today and still last the month.
 * Tap "Savings" and the card turns over to your savings goals.
 */
export function DashHero({ data, stats, onEditBudget, savings }) {
    const [flipped, setFlipped] = useState(false);
    const used = stats.budget > 0 ? Math.min(100, ((stats.totalSpent + stats.fixedCosts) / stats.budget) * 100) : 0;
    const level = !data.budget ? "ok" : used >= 100 ? "over" : used >= 80 ? "warn" : "ok";
    const saved = totalSaved(data.goals);
    const flipBtn = (
        <button type="button" className="dx-hero-flip" onClick={() => setFlipped(true)}>
            <i className="fa-solid fa-piggy-bank"></i> Savings{saved > 0 ? ` ₹${inr(saved)}` : ""} <i className="fa-solid fa-rotate"></i>
        </button>
    );

    const front = !data.budget ? (
        <section className="dx-hero dx-hero-empty">
            <div>
                <span className="dx-eyebrow light">Get started</span>
                <h2>Set your monthly money</h2>
                <p>Tell Dr. Wallet how much you have this month. We'll set essentials aside and show what's safe to spend each day.</p>
            </div>
            <div className="dx-hero-empty-actions">
                <button type="button" className="mw-btn mw-btn-light" onClick={() => onEditBudget()}>
                    <i className="fa-solid fa-wallet"></i> Set budget
                </button>
                {flipBtn}
            </div>
        </section>
    ) : (
        <section className={`dx-hero dx-hero-${level}`} aria-label="Budget overview">
            <div className="dx-hero-top">
                <div>
                    <span className="dx-eyebrow light">Safe to spend today</span>
                    <div className="dx-hero-amount">₹{inr(Math.floor(stats.avgPerDayRemaining))}</div>
                    <p className="dx-hero-sub">
                        {stats.remaining < 0
                            ? `You're ₹${inr(Math.round(-stats.remaining))} over this month's budget`
                            : `₹${inr(Math.round(stats.remaining))} left for the next ${stats.daysLeft} day${stats.daysLeft === 1 ? "" : "s"}`}
                    </p>
                </div>
                <div className="dx-hero-btns">
                    {flipBtn}
                    <button type="button" className="dx-hero-edit" onClick={() => onEditBudget(stats.budget)} aria-label="Edit budget">
                        <i className="fa-solid fa-pen"></i>
                    </button>
                </div>
            </div>
            <div className="dx-hero-track" role="progressbar" aria-valuenow={Math.round(used)} aria-valuemin="0" aria-valuemax="100" aria-label="Budget used">
                <div style={{ width: `${used}%` }}></div>
            </div>
            <div className="dx-hero-meta">
                <span>{Math.round(used)}% of budget used</span>
                <span>{new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</span>
            </div>
            <div className="dx-tiles">
                {[
                    { label: "Monthly budget", value: stats.budget },
                    { label: "Spent so far", value: stats.totalSpent },
                    { label: "Essentials", value: stats.fixedCosts },
                    { label: "Left to spend", value: Math.max(stats.remaining, 0) },
                ].map((t) => (
                    <div className="dx-tile" key={t.label}>
                        <small>{t.label}</small>
                        <b>₹{inr(Math.round(t.value))}</b>
                    </div>
                ))}
            </div>
        </section>
    );

    return (
        <FlipCard
            className="dx-hero-flipcard"
            flipped={flipped}
            label={flipped ? "Savings" : "Budget"}
            front={front}
            back={
                <section className="dx-hero dx-hero-savings">
                    <SavingsPanel goals={data.goals} checkins={data.checkins} {...savings} onFlipBack={() => setFlipped(false)} />
                </section>
            }
        />
    );
}

/** One donut built from SVG arcs. */
function Donut({ cats, total }) {
    const r = 70;
    const c = 2 * Math.PI * r;
    let offset = 0;
    return (
        <svg viewBox="0 0 180 180" className="dx-donut" role="img" aria-label="Spending by category">
            <circle cx="90" cy="90" r={r} className="dx-donut-bg" />
            <g transform="rotate(-90 90 90)">
            {cats.map((cat) => {
                const len = (cat.pct / 100) * c;
                const el = (
                    <circle
                        key={cat.name}
                        cx="90"
                        cy="90"
                        r={r}
                        stroke={cat.color}
                        strokeDasharray={`${Math.max(len - 3, 0.1)} ${c}`}
                        strokeDashoffset={-offset}
                        className="dx-donut-seg"
                    />
                );
                offset += len;
                return el;
            })}
            </g>
            <text x="90" y="86" className="dx-donut-total">₹{inr(total)}</text>
            <text x="90" y="108" className="dx-donut-label">this month</text>
        </svg>
    );
}

/** Last 7 days as bars; one tap turns the card over to a pie of categories. */
export function SpendingCharts({ expenses, monthKey }) {
    const [flipped, setFlipped] = useState(false);
    const week = computeWeeklySeries(expenses);
    const max = Math.max(...week.map((d) => d.total), 1);
    const weekTotal = week.reduce((s, d) => s + d.total, 0);
    const cats = computeCategoryBreakdown(expenses, monthKey);
    const monthTotal = cats.reduce((s, c) => s + c.total, 0);
    const insight = computeInsight(expenses, monthKey);

    const toggle = (
        <div className="mw-segment dx-chart-toggle" role="tablist" aria-label="Chart type">
            <button type="button" role="tab" aria-selected={!flipped} className={!flipped ? "on" : ""} onClick={() => setFlipped(false)}>
                <i className="fa-solid fa-chart-column"></i> Week
            </button>
            <button type="button" role="tab" aria-selected={flipped} className={flipped ? "on" : ""} onClick={() => setFlipped(true)}>
                <i className="fa-solid fa-chart-pie"></i> Categories
            </button>
        </div>
    );

    return (
        <FlipCard
            className="dx-chart-flip"
            flipped={flipped}
            label={flipped ? "Categories chart" : "Weekly chart"}
            front={
                <section className="mw-card dx-chart-card">
                    <header className="mw-card-head">
                        <div>
                            <h3><i className="fa-solid fa-calendar-week"></i> Last 7 days</h3>
                            <p>₹{inr(weekTotal)} in total · ₹{inr(Math.round(weekTotal / 7))} a day on average</p>
                        </div>
                        {toggle}
                    </header>
                    <div className="dx-bars" role="img" aria-label="Spending for each of the last 7 days" onClick={() => setFlipped(true)}>
                        {week.map((d) => (
                            <div className={`dx-bar${d.label === "Today" ? " today" : ""}`} key={d.label}>
                                <span className="dx-bar-val">{d.total ? `₹${inr(d.total)}` : ""}</span>
                                <span className="dx-bar-col"><span style={{ height: `${Math.max(3, (d.total / max) * 100)}%` }}></span></span>
                                <span className="dx-bar-label">{d.label}</span>
                            </div>
                        ))}
                    </div>
                    <div className={`dx-insight trend-${insight.trend}`}>
                        <i className={`fa-solid ${insight.trend === "down" ? "fa-arrow-trend-down" : insight.trend === "up" ? "fa-arrow-trend-up" : "fa-lightbulb"}`}></i>
                        <span><b>{insight.headline}.</b> {insight.detail}</span>
                    </div>
                </section>
            }
            back={
                <section className="mw-card dx-chart-card">
                    <header className="mw-card-head">
                        <div>
                            <h3><i className="fa-solid fa-chart-pie"></i> Where it went</h3>
                            <p>This month, by category</p>
                        </div>
                        {toggle}
                    </header>
                    {cats.length === 0 ? (
                        <p className="mw-muted">Add a few spends to see your categories.</p>
                    ) : (
                        <div className="dx-pie-wrap" onClick={() => setFlipped(false)}>
                            <Donut cats={cats} total={monthTotal} />
                            <ul className="dx-cats">
                                {cats.map((c) => (
                                    <li key={c.name}>
                                        <span className="dx-cat-icon" style={{ color: c.color, background: `${c.color}22` }}>
                                            <i className={`fa-solid ${styleForCategory(c.name).icon}`}></i>
                                        </span>
                                        <span className="dx-cat-main">
                                            <span className="dx-cat-top"><b>{c.name}</b><span>₹{inr(c.total)}</span></span>
                                            <span className="mw-track thin"><span style={{ width: `${c.pct}%`, background: c.color }}></span></span>
                                        </span>
                                        <span className="dx-cat-pct">{Math.round(c.pct)}%</span>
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

/** Rent, mess fee, recharge: what's still due this month. */
export function EssentialsCard({ fixedCosts, onAdd, onManage, onTogglePaid }) {
    const monthKey = getCurrentMonthKey();
    const total = fixedCosts.reduce((s, c) => s + Number(c.amount), 0);
    const unpaid = fixedCosts.filter((c) => c.paidMonth !== monthKey).sort((a, b) => a.dueDay - b.dueDay);

    return (
        <section className="mw-card">
            <header className="mw-card-head">
                <div>
                    <h3><i className="fa-solid fa-shield-halved"></i> Monthly essentials</h3>
                    <p>{fixedCosts.length ? `₹${inr(total)} set aside before everyday spending` : "Rent, mess fee, recharge…"}</p>
                </div>
                <button type="button" className="mw-icon-btn" onClick={onAdd} aria-label="Add monthly essential">
                    <i className="fa-solid fa-plus"></i>
                </button>
            </header>
            {fixedCosts.length === 0 ? (
                <button type="button" className="mw-empty" onClick={onAdd}>
                    <i className="fa-solid fa-house-circle-check"></i>
                    <span>Add rent or a mess fee so it's kept aside first</span>
                </button>
            ) : unpaid.length === 0 ? (
                <p className="mw-good"><i className="fa-solid fa-circle-check"></i> All essentials paid this month</p>
            ) : (
                <ul className="dx-due-list">
                    {unpaid.slice(0, 4).map((c) => {
                        const s = styleForCategory(c.category);
                        return (
                            <li key={c.id}>
                                <span className="dx-cat-icon" style={{ color: s.color, background: `${s.color}22` }}><i className={`fa-solid ${s.icon}`}></i></span>
                                <span className="dx-due-main"><b>{c.name}</b><small>{fixedCostDueCopy(c, monthKey)}</small></span>
                                <span className="dx-due-amt">₹{inr(c.amount)}</span>
                                <button type="button" className="mw-pill" onClick={() => onTogglePaid(c.id)}>Paid</button>
                            </li>
                        );
                    })}
                </ul>
            )}
            {fixedCosts.length > 0 && (
                <footer className="mw-goals-foot">
                    <span>{fixedCosts.length - unpaid.length} of {fixedCosts.length} paid</span>
                    <button type="button" className="mw-link" onClick={onManage}>Manage all</button>
                </footer>
            )}
        </section>
    );
}

/** A peek at Split: total balance and the groups, with a link to the full page. */
export function SplitPeek({ userId }) {
    const [state] = useSplit(userId);
    const rows = state.groups.slice(0, 3).map((g) => ({ g, bal: g.me ? computeBalances(g.members, g.bills)[g.me.id] || 0 : 0 }));
    const net = rows.reduce((s, r) => s + r.bal, 0);

    return (
        <section className="mw-card">
            <header className="mw-card-head">
                <div>
                    <h3><i className="fa-solid fa-people-arrows"></i> Split with friends</h3>
                    <p>
                        {state.groups.length === 0
                            ? "Share rent, trips and food with friends"
                            : Math.abs(net) < 0.5
                              ? "You're all settled up"
                              : net > 0
                                ? `You're owed ₹${inr(Math.round(net))} overall`
                                : `You owe ₹${inr(Math.round(-net))} overall`}
                    </p>
                </div>
            </header>
            {rows.length > 0 && (
                <ul className="dx-due-list">
                    {rows.map(({ g, bal }) => (
                        <li key={g.id}>
                            <span className="dx-cat-icon brand"><i className={`fa-solid ${g.icon}`}></i></span>
                            <span className="dx-due-main"><b>{g.name}</b><small>{g.members.length} people</small></span>
                            <span className={`dx-due-amt ${bal > 0.5 ? "plus" : bal < -0.5 ? "minus" : ""}`}>
                                {Math.abs(bal) < 0.5 ? "settled" : `${bal > 0 ? "+" : "−"}₹${inr(Math.round(Math.abs(bal)))}`}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
            <Link to="/split" className="mw-btn mw-btn-ghost mw-btn-block">
                {state.groups.length ? "Open Split" : "Start a group"} <i className="fa-solid fa-arrow-right"></i>
            </Link>
        </section>
    );
}
