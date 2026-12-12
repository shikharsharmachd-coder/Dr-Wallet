import { Link } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import SignupCta from "../components/SignupCta.jsx";
import { usePageStyles, usePageTitle } from "../hooks/usePageStyles.js";
import homeCss from "../styles/home.css?inline";
import responsiveCss from "../styles/responsive.css?inline";
import phoneHomeCss from "../styles/phone-home.css?inline";
import PhoneHome from "../components/phone/PhoneHome.jsx";
import { useIsPhone } from "../hooks/useIsPhone.js";
import {
    donutLegend,
    features,
    heroTags,
    ledgerRows,
    miniChartBars,
    trackerPoints,
    walletCategories,
} from "../data/homeData.js";

export default function Home() {
    usePageStyles(homeCss, responsiveCss, phoneHomeCss);
    const isPhone = useIsPhone();
    usePageTitle("Dr. Wallet | Student Expense Tracker");

    // Phones get a shorter, app-style landing page; laptops keep this one.
    if (isPhone) {
        return (
            <Layout footer={false}>
                <PhoneHome />
            </Layout>
        );
    }

    return (
        <Layout footerProps={{ variant: "home" }}>
            <main>
                {/* ========== HERO ========== */}
                <section className="hero" id="home">
                    <div className="hero-left">
                        <p className="tag">
                            <i className="fa-solid fa-circle"></i> Built for student life, not corporate budgets
                        </p>

                        <h1>Know where every <em>rupee</em> goes.</h1>

                        <p className="hero-description">
                            Mess fees, hostel rent, canteen runs, textbooks, the odd fest splurge —
                            Dr. Wallet keeps your student budget honest, so month-end
                            never catches you off guard.
                        </p>

                        <div className="hero-buttons">
                            <SignupCta>Get Started Free</SignupCta>
                            <Link to="/home#tracker" className="link-inline">
                                See how it works <i className="fa-solid fa-arrow-right"></i>
                            </Link>
                        </div>

                        <div className="hero-tags">
                            {heroTags.map((tag) => (
                                <span key={tag.label}>
                                    <i className={`fa-solid ${tag.icon}`}></i> {tag.label}
                                </span>
                            ))}
                        </div>
                    </div>

                    <div className="hero-right" aria-hidden="true">
                        <div className="wallet-card">
                            <div className="wallet-card-top">
                                <span>Monthly Budget</span>
                                <span className="wallet-pill">March</span>
                            </div>

                            <div className="wallet-balance">
                                <span className="currency">₹</span>
                                <span className="amount">8,240</span>
                                <span className="of">spent of ₹12,000</span>
                            </div>

                            <div className="wallet-progress">
                                <div className="wallet-progress-fill"></div>
                            </div>

                            <div className="wallet-categories">
                                {walletCategories.map((cat) => (
                                    <div className="cat-chip" key={cat.label}>
                                        <i className={`fa-solid ${cat.icon}`}></i>
                                        <span>{cat.label}</span>
                                        <b>{cat.amount}</b>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="mini-chart-card">
                            <span className="mini-chart-title">Last 7 days</span>
                            <div className="mini-chart">
                                {miniChartBars.map((h, i) => (
                                    <span key={i} style={{ "--h": `${h}%` }}></span>
                                ))}
                            </div>
                        </div>

                        <div className="streak-badge">
                            <i className="fa-solid fa-fire"></i>
                            <div>
                                <b>12-day streak</b>
                                <span>logging expenses daily</span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ========== ABOUT ========== */}
                <section className="about" id="about">
                    <div className="container">
                        <div className="about-visual">
                            <div className="donut-card">
                                <h4>Where a typical student's month goes</h4>

                                <div className="donut-wrap">
                                    <div className="donut-center">
                                        <b>₹12,000</b>
                                        <span>this month</span>
                                    </div>
                                </div>

                                <ul className="donut-legend">
                                    {donutLegend.map((item) => (
                                        <li key={item.label}>
                                            <i className={item.className}></i> {item.label}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        <div className="about-content">
                            <span className="eyebrow">ABOUT DR. WALLET</span>
                            <h2>Made for students, not corporate expense reports.</h2>
                            <p>
                                Most expense apps are built for salaries, invoices and tax season.
                                Dr. Wallet is built around allowance days, split hostel bills and the
                                last week of the month when the wallet always runs thin.
                            </p>
                            <p>
                                Log a spend in seconds, set a monthly budget that resets automatically,
                                and see exactly which habit is quietly draining your balance —
                                all from one clean dashboard.
                            </p>
                        </div>
                    </div>
                </section>

                {/* ========== FEATURES ========== */}
                <section className="features" id="features">
                    <div className="section-head">
                        <span className="eyebrow">FEATURES</span>
                        <h2>Everything a student budget actually needs</h2>
                    </div>

                    <div className="features-grid">
                        {features.map((f) => (
                            <article className="feature-card" key={f.title}>
                                <div className="feature-icon"><i className={`fa-solid ${f.icon}`}></i></div>
                                <h3>{f.title}</h3>
                                <p>{f.text}</p>
                            </article>
                        ))}
                    </div>
                </section>

                {/* ========== TRACKER PREVIEW ========== */}
                <section className="tracker" id="tracker">
                    <div className="container">
                        <div className="tracker-content">
                            <span className="eyebrow">THE TRACKER</span>
                            <h2>A ledger that actually reads like your life</h2>
                            <p>
                                Every entry lands in a clean, chronological ledger —
                                so "where did my money go" is answered in one glance,
                                not one spreadsheet.
                            </p>

                            <ul className="tracker-points">
                                {trackerPoints.map((point) => (
                                    <li key={point}><i className="fa-solid fa-check"></i> {point}</li>
                                ))}
                            </ul>

                            <SignupCta>Start Tracking Free</SignupCta>
                        </div>

                        <div className="ledger-card">
                            <div className="ledger-head">
                                <h4>Recent Activity</h4>
                                <span>Today</span>
                            </div>

                            {ledgerRows.map((row) => (
                                <div className="ledger-row" key={row.title}>
                                    <div className={`ledger-icon ${row.iconClass}`}>
                                        <i className={`fa-solid ${row.icon}`}></i>
                                    </div>
                                    <div className="ledger-info">
                                        <b>{row.title}</b>
                                        <span>{row.meta}</span>
                                    </div>
                                    <div className={`ledger-amount${row.income ? " in" : ""}`}>{row.amount}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ========== CTA ========== */}
                <section className="cta">
                    <div className="cta-text">
                        <h2>Your allowance deserves a plan.</h2>
                        <p>Free to use. Built for students. Set up in under two minutes.</p>
                    </div>
                    <SignupCta className="btn">Create Free Account</SignupCta>
                </section>
            </main>
        </Layout>
    );
}
