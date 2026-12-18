import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useDashData } from "../../hooks/useDashData.js";
import { computeStats, detectCategory, formatDateInput, getMonthExpenses, inr, sumAmounts } from "../../utils/dashboard.js";

/*==========================================
  PHONE HOME PAGE (≤640px)
  Plain, app-like. The preview shows the real app's main card:
  - signed in: your real numbers and today's spends
  - signed out: a small demo; tap a sample buy and the card updates
  Only real features are listed.
  The laptop home page is unchanged.
==========================================*/

const CATEGORIES = [
    { icon: "fa-utensils", label: "Mess", color: "#E6B85C" },
    { icon: "fa-mug-hot", label: "Chai", color: "#D89B72" },
    { icon: "fa-bus", label: "Auto", color: "#C9A227" },
    { icon: "fa-house", label: "Hostel", color: "#4FA97A" },
    { icon: "fa-book", label: "Books", color: "#9B7BC4" },
    { icon: "fa-mobile-screen", label: "Recharge", color: "#4F9E74" },
    { icon: "fa-film", label: "Movies", color: "#C9677F" },
    { icon: "fa-burger", label: "Snacks", color: "#E0743F" },
];

/* ---------- preview card ---------- */

const timeLabel = (iso) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

function daysLeftInMonth() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
}

/** Same maths as the app: safe today = (budget − essentials − spent) ÷ days left. */
function cardNumbers(budget, essentials, spent) {
    const daysLeft = daysLeftInMonth();
    const remaining = budget - essentials - spent;
    const pct = budget > 0 ? Math.min(100, ((spent + essentials) / budget) * 100) : 0;
    return {
        daysLeft,
        remaining,
        safe: Math.floor(Math.max(remaining, 0) / daysLeft),
        pct,
        level: pct >= 100 ? "over" : pct >= 80 ? "warn" : "ok",
    };
}

function BalanceCard({ budget, essentials, spent }) {
    const n = cardNumbers(budget, essentials, spent);
    return (
        <div className={`ph-balance ph-balance-${n.level}`}>
            <span className="ph-balance-label">Safe to spend today</span>
            <b className="ph-balance-amount" aria-live="polite">₹{inr(n.safe)}</b>
            <div className="ph-balance-track"><span style={{ width: `${n.pct}%` }}></span></div>
            <div className="ph-balance-foot">
                <span><b>₹{inr(Math.max(n.remaining, 0))}</b> left for {n.daysLeft} day{n.daysLeft === 1 ? "" : "s"}</span>
                <span>{Math.round(n.pct)}% used</span>
            </div>
            <div className="ph-balance-stats">
                <div><small>Budget</small><b>₹{inr(budget)}</b></div>
                <div><small>Spent</small><b>₹{inr(spent)}</b></div>
                <div><small>Essentials</small><b>₹{inr(essentials)}</b></div>
            </div>
        </div>
    );
}

/** "Today" list: newest 3 spends, with the day's total. */
function TodayCard({ spends, empty }) {
    const latest = [...spends].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3);
    return (
        <div className="ph-card ph-today">
            <div className="ph-card-head">
                <span>Today</span>
                <span className="ph-muted">₹{inr(sumAmounts(spends))}</span>
            </div>
            {latest.length === 0 && <p className="ph-today-empty">{empty}</p>}
            {latest.map((e) => (
                <div className="ph-row" key={e.id}>
                    <span className="ph-row-icon" style={{ color: e.color }}><i className={`fa-solid ${e.icon}`}></i></span>
                    <span className="ph-row-text">
                        <b>{e.item}</b>
                        <small>{e.category} · {timeLabel(e.date)}</small>
                    </span>
                    <span className="ph-row-amount">−₹{inr(e.amount)}</span>
                </div>
            ))}
        </div>
    );
}

/** Signed in: the user's real card, from the same data as the dashboard. */
function MyPreview({ session }) {
    const [data] = useDashData(session.id, session.email);
    const todayKey = formatDateInput(new Date());
    const today = getMonthExpenses(data.expenses).filter((e) => formatDateInput(e.date) === todayKey);

    if (!data.budget) {
        return (
            <div className="ph-balance ph-balance-ok ph-balance-setup">
                <span className="ph-balance-label">Safe to spend today</span>
                <p>Set your monthly budget and this card will show how much you can spend each day.</p>
                <Link to="/dashboard" className="ph-btn ph-btn-light">Set my budget</Link>
            </div>
        );
    }

    const stats = computeStats(data);
    return (
        <>
            <BalanceCard budget={stats.budget} essentials={stats.fixedCosts} spent={stats.totalSpent} />
            <TodayCard spends={today} empty="Nothing logged today yet." />
        </>
    );
}

/* Signed out: a demo month. Earlier spending is set so today starts near ₹164. */
const DEMO_BUDGET = 12000;
const DEMO_ESSENTIALS = 4500;
const DEMO_START = [
    { item: "Chai", amount: 20, at: [9, 10] },
    { item: "Auto to college", amount: 40, at: [9, 25] },
    { item: "Canteen lunch", amount: 70, at: [13, 15] },
];
const DEMO_TRY = [
    { item: "Samosa", amount: 15 },
    { item: "Xerox", amount: 10 },
    { item: "Recharge", amount: 199 },
    { item: "Movie", amount: 250 },
    { item: "Shoes", amount: 999 },
];

/** Today at that clock time, or a little earlier than now if that time hasn't come yet. */
function demoTime([h, m], minutesBefore) {
    const t = new Date();
    t.setHours(h, m, 0, 0);
    return t <= new Date() ? t : new Date(Date.now() - minutesBefore * 60000);
}

function demoSpend(item, amount, when = new Date()) {
    const cat = detectCategory(item);
    return {
        id: `${item}-${Date.now()}-${Math.random()}`,
        item,
        amount,
        category: cat.name,
        icon: cat.icon,
        color: cat.color,
        date: when.toISOString(),
    };
}

const demoStart = () => DEMO_START.map((d, i) => demoSpend(d.item, d.amount, demoTime(d.at, 30 - i * 10)));

function DemoPreview() {
    const [spends, setSpends] = useState(demoStart);
    // Spending before today, so the starting card reads about ₹164 a day.
    const [earlier] = useState(() => {
        const todayStart = sumAmounts(DEMO_START);
        return Math.max(0, DEMO_BUDGET - DEMO_ESSENTIALS - todayStart - 164 * daysLeftInMonth());
    });
    const spent = earlier + sumAmounts(spends);
    const changed = spends.length !== DEMO_START.length;

    return (
        <>
            <BalanceCard budget={DEMO_BUDGET} essentials={DEMO_ESSENTIALS} spent={spent} />
            <TodayCard spends={spends} empty="Nothing logged today yet." />
            <div className="ph-try">
                <div className="ph-try-head">
                    <span>Try it: tap a buy</span>
                    {changed && (
                        <button type="button" className="ph-try-reset" onClick={() => setSpends(demoStart())}>
                            <i className="fa-solid fa-rotate-left"></i> Reset
                        </button>
                    )}
                </div>
                <div className="ph-try-chips">
                    {DEMO_TRY.map((t) => (
                        <button
                            type="button"
                            key={t.item}
                            className="ph-try-chip"
                            onClick={() => setSpends((list) => [...list, demoSpend(t.item, t.amount)])}
                        >
                            <i className="fa-solid fa-plus"></i> {t.item} ₹{t.amount}
                        </button>
                    ))}
                </div>
            </div>
        </>
    );
}

const FEATURES = [
    {
        icon: "fa-gauge-high",
        title: "Safe to spend today",
        tone: "violet",
        text: "One number for how much you can spend today and still last the month.",
    },
    {
        icon: "fa-bolt",
        title: "Log a spend in 2 taps",
        tone: "teal",
        text: "Tap +, type \"chai 20\", done. The category is picked for you.",
    },
    {
        icon: "fa-people-arrows",
        title: "Split with friends",
        tone: "orange",
        text: "Room, trip or mess: add bills and see who owes whom. Settle up in one tap.",
    },
    {
        icon: "fa-house",
        title: "Rent & mess set aside first",
        tone: "amber",
        text: "Add monthly costs with due dates and mark them paid.",
    },
    {
        icon: "fa-piggy-bank",
        title: "Savings goals",
        tone: "rose",
        text: "Save for a phone or a trip. Leftover money rolls into your goal at month end.",
    },
    {
        icon: "fa-cloud",
        title: "Synced and private",
        tone: "indigo",
        text: "Log on your phone, check on your laptop. Only you can see your spends.",
    },
];

const STEPS = [
    { title: "Set your monthly money", text: "Pocket money, allowance or stipend: whatever you have this month." },
    { title: "Log spends as they happen", text: "Canteen, auto, recharge. Two taps each." },
    { title: "Check what's safe to spend", text: "Know before the last week of the month." },
];

export default function PhoneHome() {
    const { session } = useAuth();
    const [showBar, setShowBar] = useState(false);
    const [slide, setSlide] = useState(0);
    const heroRef = useRef(null);
    const carouselRef = useRef(null);

    // Carousel dots follow the swipe.
    const onCarouselScroll = () => {
        const el = carouselRef.current;
        if (!el) return;
        const card = el.firstElementChild?.offsetWidth || 1;
        setSlide(Math.round(el.scrollLeft / (card + 12)));
    };

    const goToSlide = (i) => {
        const el = carouselRef.current;
        const card = el?.firstElementChild?.offsetWidth || 0;
        el?.scrollTo({ left: i * (card + 12), behavior: "smooth" });
    };

    // Sticky "Start free" bar appears once the hero buttons scroll away.
    useEffect(() => {
        const el = heroRef.current;
        if (!el) return;
        const io = new IntersectionObserver(([entry]) => setShowBar(!entry.isIntersecting), { threshold: 0 });
        io.observe(el);
        return () => io.disconnect();
    }, []);

    const primary = session
        ? { to: "/dashboard", label: "Open my wallet" }
        : { to: "/signup", label: "Start free" };

    return (
        <main className="ph">
            {/* ===== HERO ===== */}
            <section className="ph-hero">
                <p className="ph-kicker"><i className="fa-solid fa-graduation-cap"></i> Made for students</p>
                <h1>Know where every <span className="ph-accent">rupee</span> goes.</h1>
                <p className="ph-sub">Mess, chai, autos, recharges, fest nights. Log them in seconds and see what's left before month-end.</p>

                <div className="ph-hero-btns" ref={heroRef}>
                    <Link to={primary.to} className="ph-btn ph-btn-primary">
                        {primary.label} <i className="fa-solid fa-arrow-right"></i>
                    </Link>
                    {!session && (
                        <Link to="/signin" className="ph-btn ph-btn-outline">I have an account</Link>
                    )}
                </div>
            </section>

            {/* ===== PREVIEW: the app's main card, real or demo ===== */}
            <section className="ph-section" aria-label={session ? "Your month so far" : "Try the app"}>
                <div className="ph-preview">
                    {session ? <MyPreview session={session} /> : <DemoPreview />}
                </div>
            </section>

            {/* ===== CATEGORIES ===== */}
            <section className="ph-section">
                <h2 className="ph-h2">Made for what students buy</h2>
                <div className="ph-cats">
                    {CATEGORIES.map((c) => (
                        <span className="ph-cat" key={c.label}>
                            <span className="ph-cat-icon" style={{ color: c.color }}><i className={`fa-solid ${c.icon}`}></i></span>
                            {c.label}
                        </span>
                    ))}
                </div>
            </section>

            {/* ===== FEATURES ===== */}
            <section className="ph-section">
                <h2 className="ph-h2">What you get</h2>
                <div className="ph-carousel" ref={carouselRef} onScroll={onCarouselScroll}>
                    {FEATURES.map((f) => (
                        <article className={`ph-feature ph-tone-${f.tone}`} key={f.title}>
                            <span className="ph-feature-icon"><i className={`fa-solid ${f.icon}`}></i></span>
                            <h3>{f.title}</h3>
                            <p>{f.text}</p>
                        </article>
                    ))}
                </div>
                <div className="ph-dots" role="tablist" aria-label="Features">
                    {FEATURES.map((f, i) => (
                        <button
                            type="button"
                            key={f.title}
                            className={i === slide ? "active" : ""}
                            aria-label={`Show feature ${i + 1}: ${f.title}`}
                            aria-selected={i === slide}
                            role="tab"
                            onClick={() => goToSlide(i)}
                        ></button>
                    ))}
                </div>
            </section>

            {/* ===== HOW IT WORKS ===== */}
            <section className="ph-section">
                <h2 className="ph-h2">How it works</h2>
                <ol className="ph-steps">
                    {STEPS.map((s, i) => (
                        <li key={s.title}>
                            <span className="ph-step-num">{i + 1}</span>
                            <span>
                                <b>{s.title}</b>
                                <small>{s.text}</small>
                            </span>
                        </li>
                    ))}
                </ol>
            </section>

            {/* ===== SIGN UP ===== */}
            <section className="ph-section">
                <div className="ph-card ph-end">
                    <h2>Your allowance deserves a plan.</h2>
                    <p>Free, and it takes a couple of minutes to set up.</p>
                    <Link to={primary.to} className="ph-btn ph-btn-primary">
                        {session ? "Open my wallet" : "Create free account"}
                    </Link>
                </div>
            </section>

            <footer className="ph-footer">
                <nav>
                    <Link to="/about">About</Link>
                    <Link to="/contact">Contact</Link>
                    {!session && <Link to="/signin">Sign in</Link>}
                </nav>
                <p>© {new Date().getFullYear()} Dr. Wallet · Built by students, for students</p>
            </footer>

            {/* Sticky action bar after the hero scrolls away */}
            <div className={`ph-sticky${showBar ? " show" : ""}`}>
                <span>
                    <b>Dr. Wallet</b>
                    <small>Free for students</small>
                </span>
                <Link to={primary.to} className="ph-btn ph-btn-primary">{primary.label}</Link>
            </div>
        </main>
    );
}
