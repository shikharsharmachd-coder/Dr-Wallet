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
                        Dr. Wallet started as a way to stop guessing where the month's allowance went. Now it's a
                        small budgeting tool for students.
                    </p>
                </section>

                {/* ========== STORY ========== */}
                <section className="story">
                    <div className="container">
                        <div className="story-content">
                            <span className="eyebrow">THE STORY</span>
                            <h2>Other apps didn't fit student money.</h2>
                            <p>
                                Most expense trackers assume a salary, an office commute and a fixed monthly rent.
                                Students have an allowance that has to last, a mess bill that comes all at once, and
                                a ₹100 coffee that doesn't feel like real spending until you add it up.
                            </p>
                            <p>
                                So Dr. Wallet is quick enough to use between classes, and it notices the things you
                                buy again and again, like a daily chai, and gives them their own button.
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
                                <div className="receipt-note"><i className="fa-solid fa-check"></i> Logged between classes</div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ========== HOW IT WORKS ========== */}
                <section className="how-it-works">
                    <div className="section-head">
                        <span className="eyebrow">HOW IT WORKS</span>
                        <h2>Four steps</h2>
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
                        <h2>Our rules for Dr. Wallet</h2>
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
                        <h2>Start tracking this month's money.</h2>
                        <p>Free, and it takes a couple of minutes to set up.</p>
                    </div>
                    <SignupCta className="btn">Create Free Account</SignupCta>
                </section>
            </main>
        </Layout>
    );
}
