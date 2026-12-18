import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Modal from "../Modal.jsx";
import EditProfileModal from "../EditProfileModal.jsx";
import ChangePasswordModal from "../ChangePasswordModal.jsx";
import FlipCard from "../FlipCard.jsx";
import SavingsPanel from "../goals/SavingsPanel.jsx";
import { totalSaved } from "../../utils/goals.js";
import SplitView from "../split/SplitView.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useTheme } from "../../context/ThemeContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { getInitials } from "../../utils/storage.js";
import {
    computeCategoryBreakdown,
    computeInsight,
    computeWeeklySeries,
    detectCategory,
    fixedCostDueCopy,
    formatDateInput,
    formatMonthLabel,
    getCurrentMonthKey,
    getMonthExpenses,
    inr,
    previousMonthKey,
    styleForCategory,
    sumAmounts,
} from "../../utils/dashboard.js";

/*==========================================
  PHONE APP (≤640px)
  A familiar social-app layout: top bar, tabs at the bottom,
  a big Add button in the middle, a "stories" row of frequent
  buys, a feed of spends grouped by day, and slide-up sheets.
  Laptop screens keep the original dashboard.
==========================================*/

const TABS = [
    { id: "home", label: "Home", icon: "fa-house" },
    { id: "spends", label: "Spends", icon: "fa-receipt" },
    { id: "add", label: "Add", icon: "fa-plus" },
    { id: "split", label: "Split", icon: "fa-people-arrows" },
    { id: "insights", label: "Insights", icon: "fa-chart-simple" },
];
const PAGES = [...TABS.map((t) => t.id), "profile"];

/** Most-bought items first (ties: most recent first). */
function getQuickPicks(expenses, limit = 10) {
    const groups = new Map();
    expenses.forEach((e) => {
        const key = (e.canonicalKey || e.item || "").toLowerCase();
        if (!key) return;
        const g = groups.get(key);
        if (g) g.count += 1;
        else {
            const style = styleForCategory(e.category);
            groups.set(key, {
                key,
                item: e.item,
                amount: Number(e.amount),
                icon: e.icon || style.icon,
                color: e.color || style.color,
                count: 1,
                order: groups.size,
            });
        }
    });
    return [...groups.values()].sort((a, b) => b.count - a.count || a.order - b.order).slice(0, limit);
}

const dayLabel = (key) => {
    const today = formatDateInput(new Date());
    const y = new Date();
    y.setDate(y.getDate() - 1);
    if (key === today) return "Today";
    if (key === formatDateInput(y)) return "Yesterday";
    return new Date(`${key}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
};

const timeLabel = (iso) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

function CategoryIcon({ icon, color, size = "" }) {
    return (
        <span className={`pa-cat-icon ${size}`} style={{ color, background: `${color}22` }}>
            <i className={`fa-solid ${icon}`}></i>
        </span>
    );
}

function SpendRow({ e, onOpen }) {
    const style = styleForCategory(e.category);
    return (
        <button type="button" className="pa-spend-row" onClick={() => onOpen(e.id)}>
            <CategoryIcon icon={e.icon || style.icon} color={e.color || style.color} />
            <span className="pa-spend-main">
                <b>{e.item}</b>
                <small>
                    {e.category} · {timeLabel(e.date)}
                </small>
            </span>
            <span className="pa-spend-amt">−₹{inr(e.amount)}</span>
        </button>
    );
}

/* ---------------- HOME TAB ---------------- */

/** A greeting that fits the time of day, picked fresh each visit. */
const GREETINGS = [
    { from: 5, to: 12, icon: "fa-sun", lines: ["Good morning", "Rise and shine", "Morning", "Fresh start today"] },
    { from: 12, to: 17, icon: "fa-cloud-sun", lines: ["Good afternoon", "Hey there", "Hope the day's going well", "Afternoon check-in"] },
    { from: 17, to: 22, icon: "fa-cloud-moon", lines: ["Good evening", "Welcome back", "Evening", "How was the day"] },
    { from: 22, to: 29, icon: "fa-moon", lines: ["Up late", "Night owl mode", "Still awake", "Late-night check-in"] },
];

function pickGreeting() {
    const now = new Date();
    const h = now.getHours() < 5 ? now.getHours() + 24 : now.getHours();
    const slot = GREETINGS.find((g) => h >= g.from && h < g.to) || GREETINGS[0];
    return { icon: slot.icon, text: slot.lines[Math.floor(Math.random() * slot.lines.length)] };
}

function HomeTab({ data, stats, greetingName, onQuickAdd, onOpenAdd, onEditBudget, onManageFixed, onAddFixed, onTogglePaid, onOpenSpend, goTo, goalHandlers }) {
    const picks = getQuickPicks(data.expenses);
    const monthKey = getCurrentMonthKey();
    const monthExpenses = getMonthExpenses(data.expenses);
    const recent = [...monthExpenses].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 4);
    const insight = computeInsight(data.expenses, monthKey);
    const unpaid = data.fixedCosts.filter((c) => c.paidMonth !== monthKey).sort((a, b) => a.dueDay - b.dueDay);
    const spentPct = stats.budget > 0 ? Math.min(100, ((stats.totalSpent + stats.fixedCosts) / stats.budget) * 100) : 0;
    const level = spentPct >= 100 ? "over" : spentPct >= 80 ? "warn" : "ok";
    const [greeting] = useState(pickGreeting);
    const [showSavings, setShowSavings] = useState(false);
    const saved = totalSaved(data.goals);
    const todayKey = formatDateInput(new Date());
    const todaySpends = monthExpenses.filter((e) => formatDateInput(e.date) === todayKey);
    const todayTotal = sumAmounts(todaySpends);
    const dayName = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });

    return (
        <div className="pa-tab">
            <div className="pa-greet">
                <span className="pa-greet-icon" aria-hidden="true"><i className={`fa-solid ${greeting.icon}`}></i></span>
                <div>
                    <h1>{greeting.text}, {greetingName}</h1>
                    <p>
                        {dayName} ·{" "}
                        {todayTotal > 0
                            ? `₹${inr(todayTotal)} spent today`
                            : "nothing spent yet today"}
                    </p>
                </div>
            </div>

            {/* Stories-style row: frequent buys, tap to log again */}
            <div className="pa-stories" role="list" aria-label="Frequent buys: tap to log again">
                <button type="button" className="pa-story pa-story-new" onClick={onOpenAdd} role="listitem">
                    <span className="pa-story-ring">
                        <span className="pa-story-face"><i className="fa-solid fa-plus"></i></span>
                    </span>
                    <span className="pa-story-name">New</span>
                </button>
                {picks.map((p) => (
                    <button
                        type="button"
                        className="pa-story"
                        key={p.key}
                        role="listitem"
                        onClick={() => onQuickAdd(p.item, p.amount)}
                        aria-label={`Log ${p.item} ₹${p.amount} again`}
                    >
                        <span className="pa-story-ring">
                            <span className="pa-story-face" style={{ color: p.color }}>
                                <i className={`fa-solid ${p.icon}`}></i>
                            </span>
                        </span>
                        <span className="pa-story-name">{p.item}</span>
                        <span className="pa-story-price">₹{inr(p.amount)}</span>
                    </button>
                ))}
            </div>

            {/* The one number that matters. Tap "Savings" and it turns over. */}
            <FlipCard
                className="pa-hero-flip"
                flipped={showSavings}
                label={showSavings ? "Savings" : "Budget"}
                back={
                    <section className="pa-hero pa-hero-savings">
                        <SavingsPanel goals={data.goals} checkins={data.checkins} {...goalHandlers} onFlipBack={() => setShowSavings(false)} />
                    </section>
                }
                front={data.budget ? (
                <section className={`pa-hero pa-hero-${level}`}>
                    <div className="pa-hero-top">
                        <span>Safe to spend today</span>
                        <span className="pa-hero-btns">
                            <button type="button" className="pa-hero-flip-btn" onClick={() => setShowSavings(true)}>
                                <i className="fa-solid fa-piggy-bank"></i> {saved > 0 ? `₹${inr(saved)}` : "Savings"}
                            </button>
                        <button type="button" className="pa-hero-edit" onClick={() => onEditBudget(stats.budget)} aria-label="Edit budget">
                            <i className="fa-solid fa-pen"></i>
                        </button>
                        </span>
                    </div>
                    <div className="pa-hero-amount">₹{inr(Math.floor(stats.avgPerDayRemaining))}</div>
                    <div className="pa-hero-track"><div style={{ width: `${spentPct}%` }}></div></div>
                    <div className="pa-hero-foot">
                        <span>
                            <b>₹{inr(Math.max(stats.remaining, 0))}</b> left for {stats.daysLeft} day{stats.daysLeft === 1 ? "" : "s"}
                        </span>
                        <span>{Math.round(spentPct)}% used</span>
                    </div>
                    <div className="pa-hero-stats">
                        <div><small>Budget</small><b>₹{inr(stats.budget)}</b></div>
                        <div><small>Spent</small><b>₹{inr(stats.totalSpent)}</b></div>
                        <div><small>Essentials</small><b>₹{inr(stats.fixedCosts)}</b></div>
                    </div>
                </section>
            ) : (
                <section className="pa-hero pa-hero-empty">
                    <i className="fa-solid fa-piggy-bank"></i>
                    <h2>Set your monthly money</h2>
                    <p>Tell us how much you have this month and we'll show what's safe to spend each day.</p>
                    <button type="button" className="pa-btn pa-btn-light" onClick={() => onEditBudget()}>Set budget</button>
                    <button type="button" className="pa-hero-flip-btn" onClick={() => setShowSavings(true)}>
                        <i className="fa-solid fa-piggy-bank"></i> See savings
                    </button>
                </section>
            )}
            />

            {/* Essentials that still need paying */}
            <section className="pa-card">
                <div className="pa-card-head">
                    <h3><i className="fa-solid fa-shield-halved"></i> Monthly essentials</h3>
                    <button type="button" className="pa-link" onClick={data.fixedCosts.length ? onManageFixed : onAddFixed}>
                        {data.fixedCosts.length ? "Manage" : "Add"}
                    </button>
                </div>
                {data.fixedCosts.length === 0 ? (
                    <p className="pa-muted">Add rent, mess fee or a recharge so it's set aside before everyday spending.</p>
                ) : unpaid.length === 0 ? (
                    <p className="pa-good"><i className="fa-solid fa-circle-check"></i> All essentials paid this month</p>
                ) : (
                    unpaid.slice(0, 3).map((c) => {
                        const style = styleForCategory(c.category);
                        return (
                            <div className="pa-due-row" key={c.id}>
                                <CategoryIcon icon={style.icon} color={style.color} />
                                <span className="pa-spend-main">
                                    <b>{c.name}</b>
                                    <small>{fixedCostDueCopy(c, monthKey)}</small>
                                </span>
                                <span className="pa-due-amt">₹{inr(c.amount)}</span>
                                <button type="button" className="pa-pill-btn" onClick={() => onTogglePaid(c.id)}>Paid</button>
                            </div>
                        );
                    })
                )}
            </section>

            {/* Month-over-month insight */}
            <section className={`pa-card pa-insight pa-insight-${insight.trend}`}>
                <i className={`fa-solid ${insight.trend === "down" ? "fa-arrow-trend-down" : insight.trend === "up" ? "fa-arrow-trend-up" : "fa-lightbulb"}`}></i>
                <div>
                    <b>{insight.headline}</b>
                    <p>{insight.detail}</p>
                </div>
            </section>

            {/* Latest spends */}
            <section className="pa-card">
                <div className="pa-card-head">
                    <h3><i className="fa-solid fa-clock-rotate-left"></i> Recent</h3>
                    {recent.length > 0 && <button type="button" className="pa-link" onClick={() => goTo("spends")}>See all</button>}
                </div>
                {recent.length === 0 ? (
                    <div className="pa-empty">
                        <i className="fa-solid fa-receipt"></i>
                        <p>No spends yet this month. Tap the <b>+</b> button to add your first one.</p>
                    </div>
                ) : (
                    recent.map((e) => <SpendRow key={e.id} e={e} onOpen={onOpenSpend} />)
                )}
            </section>
        </div>
    );
}

/* ---------------- SPENDS TAB ---------------- */

function SpendsTab({ data, monthKey, onMonthChange, onOpenSpend, onExport }) {
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("all");
    const monthExpenses = getMonthExpenses(data.expenses, monthKey);
    const categories = [...new Set(monthExpenses.map((e) => e.category))];
    const q = search.trim().toLowerCase();
    const visible = monthExpenses
        .filter((e) => category === "all" || e.category === category)
        .filter((e) => !q || e.item.toLowerCase().includes(q) || e.category.toLowerCase().includes(q))
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    const days = [];
    visible.forEach((e) => {
        const key = formatDateInput(e.date);
        const last = days[days.length - 1];
        if (last && last.key === key) last.items.push(e);
        else days.push({ key, items: [e] });
    });

    const isCurrent = monthKey === getCurrentMonthKey();
    const nextMonth = () => {
        const [y, m] = monthKey.split("-").map(Number);
        const d = new Date(y, m, 1);
        onMonthChange(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    };

    return (
        <div className="pa-tab">
            <div className="pa-month-switch">
                <button type="button" aria-label="Previous month" onClick={() => onMonthChange(previousMonthKey(monthKey))}>
                    <i className="fa-solid fa-chevron-left"></i>
                </button>
                <div>
                    <b>{formatMonthLabel(monthKey)}</b>
                    <small>₹{inr(sumAmounts(monthExpenses))} · {monthExpenses.length} spend{monthExpenses.length === 1 ? "" : "s"}</small>
                </div>
                <button type="button" aria-label="Next month" onClick={nextMonth} disabled={isCurrent}>
                    <i className="fa-solid fa-chevron-right"></i>
                </button>
            </div>

            <label className="pa-search">
                <i className="fa-solid fa-magnifying-glass"></i>
                <input type="search" placeholder="Search spends" value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>

            {categories.length > 1 && (
                <div className="pa-chips" role="tablist" aria-label="Filter by category">
                    {["all", ...categories].map((c) => (
                        <button
                            type="button"
                            key={c}
                            role="tab"
                            aria-selected={category === c}
                            className={`pa-chip${category === c ? " active" : ""}`}
                            onClick={() => setCategory(c)}
                        >
                            {c === "all" ? "All" : c}
                        </button>
                    ))}
                </div>
            )}

            {days.length === 0 ? (
                <div className="pa-card pa-empty">
                    <i className="fa-solid fa-receipt"></i>
                    <p>{monthExpenses.length ? "Nothing matches your search." : "No spends in this month."}</p>
                </div>
            ) : (
                days.map((d) => (
                    <section className="pa-day" key={d.key}>
                        <div className="pa-day-head">
                            <span>{dayLabel(d.key)}</span>
                            <span>₹{inr(sumAmounts(d.items))}</span>
                        </div>
                        <div className="pa-card pa-day-list">
                            {d.items.map((e) => <SpendRow key={e.id} e={e} onOpen={onOpenSpend} />)}
                        </div>
                    </section>
                ))
            )}

            {visible.length > 0 && (
                <button type="button" className="pa-btn pa-btn-ghost pa-export" onClick={() => onExport(visible)}>
                    <i className="fa-solid fa-file-arrow-down"></i> Export as CSV
                </button>
            )}
        </div>
    );
}

/* ---------------- INSIGHTS TAB ---------------- */

function InsightsTab({ data, monthKey }) {
    const week = computeWeeklySeries(data.expenses);
    const weekMax = Math.max(...week.map((d) => d.total), 1);
    const weekTotal = week.reduce((s, d) => s + d.total, 0);
    const cats = computeCategoryBreakdown(data.expenses, monthKey);
    const insight = computeInsight(data.expenses, monthKey);
    const monthExpenses = getMonthExpenses(data.expenses, monthKey);
    const total = sumAmounts(monthExpenses);
    const avg = monthExpenses.length ? Math.round(total / monthExpenses.length) : 0;
    const biggest = [...monthExpenses].sort((a, b) => b.amount - a.amount)[0];

    return (
        <div className="pa-tab">
            <div className="pa-greet">
                <h1>Insights</h1>
                <p>{formatMonthLabel(monthKey)}</p>
            </div>

            <div className="pa-tiles">
                <div className="pa-tile"><small>Spent</small><b>₹{inr(total)}</b></div>
                <div className="pa-tile"><small>Spends</small><b>{monthExpenses.length}</b></div>
                <div className="pa-tile"><small>Average</small><b>₹{inr(avg)}</b></div>
                <div className="pa-tile"><small>Biggest</small><b>{biggest ? `₹${inr(biggest.amount)}` : "—"}</b></div>
            </div>

            <section className="pa-card">
                <div className="pa-card-head">
                    <h3><i className="fa-solid fa-calendar-week"></i> Last 7 days</h3>
                    <span className="pa-muted">₹{inr(weekTotal)}</span>
                </div>
                <div className="pa-bars" role="img" aria-label="Spending for each of the last 7 days">
                    {week.map((d) => (
                        <div className="pa-bar" key={d.label}>
                            <span className="pa-bar-val">{d.total ? `₹${inr(d.total)}` : ""}</span>
                            <span className="pa-bar-fill" style={{ height: `${Math.max(4, (d.total / weekMax) * 100)}%` }}></span>
                            <span className="pa-bar-label">{d.label === "Today" ? "Today" : d.label.slice(0, 3)}</span>
                        </div>
                    ))}
                </div>
            </section>

            <section className="pa-card">
                <div className="pa-card-head">
                    <h3><i className="fa-solid fa-chart-pie"></i> Where it went</h3>
                </div>
                {cats.length === 0 ? (
                    <p className="pa-muted">Add a few spends to see your categories.</p>
                ) : (
                    cats.map((c) => (
                        <div className="pa-cat-row" key={c.name}>
                            <CategoryIcon icon={styleForCategory(c.name).icon} color={c.color} />
                            <div className="pa-cat-main">
                                <div className="pa-cat-top">
                                    <b>{c.name}</b>
                                    <span>₹{inr(c.total)}</span>
                                </div>
                                <div className="pa-cat-track">
                                    <div style={{ width: `${c.pct}%`, background: c.color }}></div>
                                </div>
                            </div>
                            <span className="pa-cat-pct">{Math.round(c.pct)}%</span>
                        </div>
                    ))
                )}
            </section>

            <section className={`pa-card pa-insight pa-insight-${insight.trend}`}>
                <i className={`fa-solid ${insight.trend === "down" ? "fa-arrow-trend-down" : insight.trend === "up" ? "fa-arrow-trend-up" : "fa-lightbulb"}`}></i>
                <div>
                    <b>{insight.headline}</b>
                    <p>{insight.detail}</p>
                </div>
            </section>
        </div>
    );
}

/* ---------------- PROFILE TAB ---------------- */

function Row({ icon, label, value, onClick, to, danger }) {
    const inner = (
        <>
            <span className={`pa-row-icon${danger ? " danger" : ""}`}><i className={`fa-solid ${icon}`}></i></span>
            <span className="pa-row-label">{label}</span>
            {value && <span className="pa-row-value">{value}</span>}
            {!danger && <i className="fa-solid fa-chevron-right pa-row-chev"></i>}
        </>
    );
    return to ? (
        <Link to={to} className={`pa-row${danger ? " danger" : ""}`}>{inner}</Link>
    ) : (
        <button type="button" className={`pa-row${danger ? " danger" : ""}`} onClick={onClick}>{inner}</button>
    );
}


function ProfileTab({ stats, fixedCount, onEditBudget, onManageFixed, onExportMonth }) {
    const { getAccount, logout, getMenuName } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const { showToast } = useToast();
    const navigate = useNavigate();
    const [sheet, setSheet] = useState(null); // "profile" | "password"
    const account = getAccount() || {};

    const handleLogout = () => {
        showToast("You have been successfully logged out", "info");
        logout();
        navigate("/home");
    };

    return (
        <div className="pa-tab">
            <section className="pa-profile">
                <span className="pa-avatar-lg">{getInitials(account.name || getMenuName())}</span>
                <h2>{account.name}</h2>
                {account.username && <p className="pa-handle">@{account.username}</p>}
                {(account.college || account.studentClass) && (
                    <p className="pa-muted">
                        <i className="fa-solid fa-graduation-cap"></i> {[account.college, account.studentClass].filter(Boolean).join(" · ")}
                    </p>
                )}
                <button type="button" className="pa-btn pa-btn-ghost" onClick={() => setSheet("profile")}>Edit profile</button>
            </section>

            <div className="pa-group-label">Money</div>
            <div className="pa-card pa-rows">
                <Row icon="fa-wallet" label="Monthly budget" value={stats.budget ? `₹${inr(stats.budget)}` : "Not set"} onClick={() => onEditBudget(stats.budget || undefined)} />
                <Row icon="fa-shield-halved" label="Monthly essentials" value={fixedCount ? `${fixedCount}` : ""} onClick={onManageFixed} />
                <Row icon="fa-file-arrow-down" label="Export this month (CSV)" onClick={onExportMonth} />
            </div>

            <div className="pa-group-label">Account</div>
            <div className="pa-card pa-rows">
                <Row icon="fa-key" label="Change password" onClick={() => setSheet("password")} />
                <button type="button" className="pa-row" onClick={toggleTheme} role="switch" aria-checked={theme === "dark"}>
                    <span className="pa-row-icon"><i className={`fa-solid ${theme === "dark" ? "fa-moon" : "fa-sun"}`}></i></span>
                    <span className="pa-row-label">Dark mode</span>
                    <span className={`pa-switch${theme === "dark" ? " on" : ""}`}><span></span></span>
                </button>
            </div>

            <div className="pa-group-label">More</div>
            <div className="pa-card pa-rows">
                <Row icon="fa-globe" label="Dr. Wallet home page" to="/home" />
                <Row icon="fa-circle-info" label="About Dr. Wallet" to="/about" />
                <Row icon="fa-headset" label="Help & contact" to="/contact" />
                <Row icon="fa-right-from-bracket" label="Log out" onClick={handleLogout} danger />
            </div>

            {sheet === "profile" && <EditProfileModal onClose={() => setSheet(null)} />}
            {sheet === "password" && <ChangePasswordModal onClose={() => setSheet(null)} />}
        </div>
    );
}

/* ---------------- ADD SHEET ---------------- */

function AddSheet({ expenses, onAdd, onClose }) {
    const [item, setItem] = useState("");
    const [amount, setAmount] = useState("");
    const [error, setError] = useState("");
    const itemRef = useRef(null);
    const picks = useMemo(() => getQuickPicks(expenses, 8), [expenses]);
    const cat = item.trim() ? detectCategory(item) : null;

    useEffect(() => {
        const t = setTimeout(() => itemRef.current?.focus(), 250);
        return () => clearTimeout(t);
    }, []);

    const submit = (e, close) => {
        e.preventDefault();
        const value = Number(amount);
        if (item.trim().length < 2) return setError("What did you buy?");
        if (!Number.isFinite(value) || value <= 0) return setError("Enter the amount");
        onAdd(item.trim(), value);
        close();
    };

    return (
        <Modal onClose={onClose} className="pa-sheet-overlay">
            {(close) => (
                <form className="modal-box pa-sheet" onSubmit={(e) => submit(e, close)} noValidate>
                    <div className="pa-sheet-head">
                        <h3>Add a spend</h3>
                        <button type="button" className="modal-close" aria-label="Close" onClick={close}>
                            <i className="fa-solid fa-xmark"></i>
                        </button>
                    </div>

                    <label className="pa-amount">
                        <span>₹</span>
                        <input
                            type="number"
                            inputMode="decimal"
                            min="1"
                            placeholder="0"
                            aria-label="Amount in rupees"
                            value={amount}
                            onChange={(e) => {
                                setAmount(e.target.value);
                                setError("");
                            }}
                        />
                    </label>

                    <label className="pa-item">
                        {cat ? (
                            <CategoryIcon icon={cat.icon} color={cat.color} />
                        ) : (
                            <span className="pa-cat-icon pa-cat-blank"><i className="fa-solid fa-tag"></i></span>
                        )}
                        <input
                            ref={itemRef}
                            type="text"
                            placeholder="What did you buy? e.g. Chai"
                            aria-label="What did you buy"
                            value={item}
                            maxLength={60}
                            onChange={(e) => {
                                setItem(e.target.value);
                                setError("");
                            }}
                        />
                    </label>
                    <p className="pa-detected">{cat ? <>Category: <b>{cat.name}</b></> : "We'll pick the category for you"}</p>

                    {picks.length > 0 && (
                        <div className="pa-chips pa-sheet-picks" aria-label="Fill from a frequent buy">
                            {picks.map((p) => (
                                <button
                                    type="button"
                                    key={p.key}
                                    className="pa-chip"
                                    onClick={() => {
                                        setItem(p.item);
                                        setAmount(String(p.amount));
                                        setError("");
                                    }}
                                >
                                    <i className={`fa-solid ${p.icon}`} style={{ color: p.color }}></i> {p.item} · ₹{inr(p.amount)}
                                </button>
                            ))}
                        </div>
                    )}

                    <span className="error-text" aria-live="polite">{error}</span>
                    <button type="submit" className="pa-btn pa-btn-primary pa-sheet-submit">
                        <i className="fa-solid fa-plus"></i> Add spend
                    </button>
                </form>
            )}
        </Modal>
    );
}

/* ---------------- SHELL ---------------- */

export default function PhoneApp(props) {
    const { data, stats, monthKey, onMonthChange, greetingName, onAdd, onEditSpend, onEditBudget, onAddFixed, onManageFixed, onTogglePaid, onExport, goalHandlers, onLogSplitShare, userId } = props;
    const { getMenuName } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const [tab, setTab] = useState(() => {
        const fromHash = window.location.hash.slice(1);
        return PAGES.includes(fromHash) && fromHash !== "add" ? fromHash : "home";
    });
    const [adding, setAdding] = useState(false);

    const goTo = (id) => {
        if (id === "add") return setAdding(true);
        setTab(id);
        window.history.replaceState(null, "", id === "home" ? window.location.pathname : `#${id}`);
        window.scrollTo({ top: 0 });
    };

    const exportMonth = () => onExport(getMonthExpenses(data.expenses, monthKey));

    return (
        <div className="pa-app">
            <header className="pa-topbar">
                <Link to="/home" className="pa-logo" aria-label="Dr. Wallet home page"><i className="fa-solid fa-wallet"></i> Dr. Wallet</Link>
                <div className="pa-top-actions">
                    <button type="button" className="pa-icon-btn" onClick={toggleTheme} aria-label="Switch light or dark mode">
                        <i className={`fa-solid ${theme === "dark" ? "fa-sun" : "fa-moon"}`}></i>
                    </button>
                    <button type="button" className={`pa-avatar${tab === "profile" ? " active" : ""}`} onClick={() => goTo("profile")} aria-label="Open profile">
                        {getInitials(getMenuName())}
                    </button>
                </div>
            </header>

            <main className="pa-content">
                {tab === "home" && (
                    <HomeTab
                        data={data}
                        stats={stats}
                        greetingName={greetingName}
                        onQuickAdd={onAdd}
                        onOpenAdd={() => setAdding(true)}
                        onEditBudget={onEditBudget}
                        onManageFixed={onManageFixed}
                        onAddFixed={onAddFixed}
                        onTogglePaid={onTogglePaid}
                        onOpenSpend={onEditSpend}
                        goTo={goTo}
                        goalHandlers={goalHandlers}
                    />
                )}
                {tab === "spends" && (
                    <SpendsTab data={data} monthKey={monthKey} onMonthChange={onMonthChange} onOpenSpend={onEditSpend} onExport={onExport} />
                )}
                {tab === "split" && <SplitView userId={userId} onLogShare={onLogSplitShare} />}
                {tab === "insights" && <InsightsTab data={data} monthKey={getCurrentMonthKey()} />}
                {tab === "profile" && (
                    <ProfileTab
                        stats={stats}
                        fixedCount={data.fixedCosts.length}
                        onEditBudget={onEditBudget}
                        onManageFixed={data.fixedCosts.length ? onManageFixed : onAddFixed}
                        onExportMonth={exportMonth}
                    />
                )}
            </main>

            <nav className="pa-tabbar" aria-label="Main">
                {TABS.map((t) =>
                    t.id === "add" ? (
                        <button type="button" key={t.id} className="pa-tab-add" onClick={() => goTo("add")} aria-label="Add a spend">
                            <i className="fa-solid fa-plus"></i>
                        </button>
                    ) : (
                        <button
                            type="button"
                            key={t.id}
                            className={`pa-tab-btn${tab === t.id ? " active" : ""}`}
                            onClick={() => goTo(t.id)}
                            aria-current={tab === t.id ? "page" : undefined}
                        >
                            <i className={`fa-solid ${t.icon}`}></i>
                            <span>{t.label}</span>
                        </button>
                    )
                )}
            </nav>

            {adding && <AddSheet expenses={data.expenses} onAdd={onAdd} onClose={() => setAdding(false)} />}
        </div>
    );
}
