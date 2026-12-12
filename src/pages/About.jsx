import Layout from "../components/Layout.jsx";
import SignupCta from "../components/SignupCta.jsx";
import { usePageStyles, usePageTitle } from "../hooks/usePageStyles.js";
import aboutCss from "../styles/about.css?inline";
import responsiveCss from "../styles/responsive.css?inline";
import { receiptItems, steps, values } from "../data/aboutData.js";

export default function About() {
    usePageStyles(aboutCss, responsiveCss);
    usePageTitle("About Us | Dr. Wallet");

    const receiptTotal = receiptItems.reduce((sum, item) => sum + item.amount, 0);

    return (
        <Layout>
            <main>
                {/* ========== HERO ========== */}
                <section className="about-hero">
                    <span className="eyebrow">ABOUT DR. WALLET</span>
                    <h1>Built by a student who kept <em>losing track</em> of ₹100 coffees.</h1>
                    <p>
                        Dr. Wallet started as a way to stop guessing where the month's allowance went — now it's a
                        small, honest tool for anyone tired of budgeting apps built for salaries, not students.
                    </p>
                </section>

                {/* ========== STORY ========== */}
                <section className="story">
                    <div className="container">
                        <div className="story-content">
                            <span className="eyebrow">THE STORY</span>
                            <h2>Every app felt like it was built for someone else's money.</h2>
                            <p>
                                Most expense trackers assume a salary, an office commute and a fixed monthly rent.
                                Student life doesn't look like that — it's an allowance that has to stretch, a mess
                                bill that hits all at once, and the same ₹100 coffee that quietly adds up without ever
                                feeling like "real spending."
                            </p>
                            <p>
                                Dr. Wallet was built to fit that reality instead of fighting it — fast enough to log an
                                expense between classes, and smart enough to notice when a habit (hello, daily chai)
                                deserves its own spotlight.
                            </p>
                        </div>

                        <div className="story-visual">
                            <div className="receipt-card">
                                <div className="receipt-head">
                                    DR. WALLET
                                    <span>Today's Spending</span>
                                </div>
                                {receiptItems.map((item) => (
                                    <div className="receipt-row" key={item.label}>
                                        <span><i className={`fa-solid ${item.icon}`} style={{ color: "var(--color-primary)", width: 18 }}></i> {item.label}</span>
                                        <span>₹{item.amount}</span>
                                    </div>
                                ))}
                                <div className="receipt-total">
                                    <span>Total</span>
                                    <span>₹{receiptTotal}</span>
                                </div>
                                <div className="receipt-note">✓ Logged in under 30 seconds</div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ========== HOW IT WORKS ========== */}
                <section className="how-it-works">
                    <div className="section-head">
                        <span className="eyebrow">HOW IT WORKS</span>
                        <h2>From allowance to insight, in four steps</h2>
                    </div>

                    <div className="steps-grid">
                        {steps.map((step, i) => (
                            <div className="step-card" key={step.title}>
                                <div className="step-number">{i + 1}</div>
                                <h3>{step.title}</h3>
                                <p>{step.text}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ========== VALUES ========== */}
                <section className="values">
                    <div className="section-head">
                        <span className="eyebrow">WHAT WE CARE ABOUT</span>
                        <h2>The principles behind Dr. Wallet</h2>
                    </div>

                    <div className="values-grid">
                        {values.map((value) => (
                            <div className="value-card" key={value.title}>
                                <div className="value-icon"><i className={`fa-solid ${value.icon}`}></i></div>
                                <h3>{value.title}</h3>
                                <p>{value.text}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ========== CTA ========== */}
                <section className="cta">
                    <div className="cta-text">
                        <h2>Ready to actually know where your money goes?</h2>
                        <p>Free to use. Built for students. Set up in under two minutes.</p>
                    </div>
                    <SignupCta className="btn">Create Free Account</SignupCta>
                </section>
            </main>
        </Layout>
    );
}
