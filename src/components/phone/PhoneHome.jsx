import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

/*==========================================
  PHONE HOME PAGE (≤640px)
  Short, lively, app-like. Only real features are listed.
  The laptop home page is unchanged.
==========================================*/

const CATEGORIES = [
    { icon: "fa-utensils", label: "Mess", color: "#E6B85C" },
    { icon: "fa-mug-hot", label: "Chai", color: "#D89B72" },
    { icon: "fa-bus", label: "Auto", color: "#E0C341" },
    { icon: "fa-house", label: "Hostel", color: "#75C49A" },
    { icon: "fa-book", label: "Books", color: "#B79AD6" },
    { icon: "fa-mobile-screen", label: "Recharge", color: "#67B58A" },
    { icon: "fa-film", label: "Movies", color: "#D9829A" },
    { icon: "fa-burger", label: "Snacks", color: "#F08A5D" },
];

const FEATURES = [
    {
        icon: "fa-gauge-high",
        title: "Safe to spend today",
        text: "One number tells you how much you can spend today without wrecking the rest of the month.",
        tone: "violet",
    },
    {
        icon: "fa-bolt",
        title: "Log a spend in 2 taps",
        text: "Tap +, type \"chai 20\", done. We pick the category for you, and your usual buys are one tap away.",
        tone: "teal",
    },
    {
        icon: "fa-shield-halved",
        title: "Rent & mess set aside first",
        text: "Monthly essentials are reserved before everyday spending, with due-date reminders and a Paid button.",
        tone: "amber",
    },
    {
        icon: "fa-chart-simple",
        title: "See where it went",
        text: "Last-7-days chart, category breakdown, and how this month compares with the last.",
        tone: "rose",
    },
    {
        icon: "fa-cloud",
        title: "Synced and private",
        text: "Log on your phone, check on your laptop. Your data is locked to your account: nobody else can see it.",
        tone: "indigo",
    },
];

const STEPS = [
    { icon: "fa-wallet", title: "Set your monthly money", text: "Pocket money, allowance or stipend: whatever you have this month." },
    { icon: "fa-plus", title: "Log spends as they happen", text: "Two taps from anywhere: canteen, auto, recharge." },
    { icon: "fa-gauge-high", title: "Check what's safe to spend", text: "Know before the last week of the month, not after." },
];

/** Counts up from 0 to `to` once, for the preview card. */
function useCountUp(to, ms = 1100) {
    const [value, setValue] = useState(0);
    useEffect(() => {
        let raf;
        const start = performance.now();
        const tick = (now) => {
            const t = Math.min(1, (now - start) / ms);
            setValue(Math.round(to * (1 - Math.pow(1 - t, 3))));
            if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [to, ms]);
    return value;
}

export default function PhoneHome() {
    const { session } = useAuth();
    const safe = useCountUp(164);
    const [slide, setSlide] = useState(0);
    const [showBar, setShowBar] = useState(false);
    const carouselRef = useRef(null);
    const heroRef = useRef(null);

    // Carousel dots follow the swipe.
    const onCarouselScroll = () => {
        const el = carouselRef.current;
        if (!el) return;
        const card = el.firstElementChild?.offsetWidth || 1;
        setSlide(Math.round(el.scrollLeft / (card + 12)));
    };

    // Sticky "Start free" bar appears once the hero buttons scroll away.
    useEffect(() => {
        const el = heroRef.current;
        if (!el) return;
        const io = new IntersectionObserver(([entry]) => setShowBar(!entry.isIntersecting), { threshold: 0 });
        io.observe(el);
        return () => io.disconnect();
    }, []);

    const goToSlide = (i) => {
        const el = carouselRef.current;
        const card = el?.firstElementChild?.offsetWidth || 0;
        el?.scrollTo({ left: i * (card + 12), behavior: "smooth" });
    };

    const primary = session
        ? { to: "/dashboard", label: "Open my wallet", icon: "fa-arrow-right" }
        : { to: "/signup", label: "Start free", icon: "fa-arrow-right" };

    return (
        <main className="ph">
            {/* ===== HERO ===== */}
            <section className="ph-hero">
                <span className="ph-blob ph-blob-1"></span>
                <span className="ph-blob ph-blob-2"></span>
                <span className="ph-blob ph-blob-3"></span>

                <span className="ph-badge"><i className="fa-solid fa-graduation-cap"></i> Made for hostel life</span>
                <h1>
                    Know where every <span className="ph-grad">rupee</span> goes.
                </h1>
                <p className="ph-sub">Mess, chai, autos, recharges, fest nights. Track it in seconds and never get caught off guard at month-end.</p>

                <div className="ph-hero-btns" ref={heroRef}>
                    <Link to={primary.to} className="ph-btn ph-btn-primary">
                        {primary.label} <i className={`fa-solid ${primary.icon}`}></i>
                    </Link>
                    {!session && (
                        <Link to="/signin" className="ph-btn ph-btn-glass">I have an account</Link>
                    )}
                </div>

                {/* Live-looking preview of the app */}
                <div className="ph-preview" aria-hidden="true">
                    <div className="ph-preview-card">
                        <span className="ph-preview-label">Safe to spend today</span>
                        <b className="ph-preview-amount">₹{safe}</b>
                        <div className="ph-preview-track"><span></span></div>
                        <div className="ph-preview-foot">
                            <span>₹3,286 left for 20 days</span>
                            <span>73% used</span>
                        </div>
                    </div>
                    <div className="ph-float ph-float-1">
                        <span className="ph-float-icon" style={{ color: "#D89B72" }}><i className="fa-solid fa-mug-hot"></i></span>
                        <span><b>Chai</b><small>Coffee & Tea</small></span>
                        <em>−₹20</em>
                    </div>
                    <div className="ph-float ph-float-2">
                        <span className="ph-float-icon" style={{ color: "#75C49A" }}><i className="fa-solid fa-house"></i></span>
                        <span><b>Hostel rent</b><small>Due in 3 days</small></span>
                        <em className="ok">Set aside</em>
                    </div>
                </div>
            </section>

            {/* ===== CATEGORY STORIES ===== */}
            <section className="ph-section">
                <h2 className="ph-h2">Built around what students actually buy</h2>
                <div className="ph-stories">
                    {[...CATEGORIES, ...CATEGORIES].map((c, i) => (
                        <span className="ph-story" key={`${c.label}-${i}`} aria-hidden={i >= CATEGORIES.length}>
                            <span className="ph-story-ring">
                                <span className="ph-story-face" style={{ color: c.color }}><i className={`fa-solid ${c.icon}`}></i></span>
                            </span>
                            <span className="ph-story-name">{c.label}</span>
                        </span>
                    ))}
                </div>
            </section>

            {/* ===== FEATURE CAROUSEL ===== */}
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
                            <div>
                                <b><i className={`fa-solid ${s.icon}`}></i> {s.title}</b>
                                <p>{s.text}</p>
                            </div>
                        </li>
                    ))}
                </ol>
            </section>

            {/* ===== FINAL CTA ===== */}
            <section className="ph-section">
                <div className="ph-cta">
                    <i className="fa-solid fa-wallet"></i>
                    <h2>Your allowance deserves a plan.</h2>
                    <p>Free for students. Set up in under two minutes.</p>
                    <Link to={primary.to} className="ph-btn ph-btn-light">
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
