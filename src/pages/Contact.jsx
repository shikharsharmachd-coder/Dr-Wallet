import { useRef, useState } from "react";
import Layout from "../components/Layout.jsx";
import SignupCta from "../components/SignupCta.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { usePageStyles, usePageTitle } from "../hooks/usePageStyles.js";
import { useReveal } from "../hooks/useReveal.js";
import { wait } from "../utils/storage.js";
import { EMAIL_RE } from "../utils/validators.js";
import contactCss from "../styles/contact.css?inline";
import responsiveCss from "../styles/responsive.css?inline";
import { contactPoints, faqs, infoCards } from "../data/contactData.js";

const EMPTY_FORM = { name: "", email: "", subject: "", message: "" };

/** Pretend to send the message. Returns a Promise, like a real API call would. */
async function sendMessage(form) {
    await wait(700);
    return { ok: true, firstName: form.name.split(" ")[0] };
}

function validate(form) {
    const errors = {};
    if (form.name.trim().length < 2) errors.name = "Enter your name";
    if (!EMAIL_RE.test(form.email.trim())) errors.email = "Enter a valid email address";
    if (form.subject.trim().length < 3) errors.subject = "Give your message a short subject";
    if (form.message.trim().length < 10) errors.message = "Message should be at least 10 characters";
    return errors;
}

export default function Contact() {
    usePageStyles(contactCss, responsiveCss);
    usePageTitle("Contact Us | Dr. Wallet");

    const { showToast } = useToast();
    const [form, setForm] = useState(EMPTY_FORM);
    const [errors, setErrors] = useState({});
    const [sending, setSending] = useState(false);

    // Refs so we can move focus to the first field that has a problem.
    const fieldRefs = {
        name: useRef(null),
        email: useRef(null),
        subject: useRef(null),
        message: useRef(null),
    };

    const revealRef = useReveal(".info-card, .contact-left, .contact-right, .faq-container details");

    const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        const nextErrors = validate(form);
        setErrors(nextErrors);

        const firstBad = Object.keys(nextErrors)[0];
        if (firstBad) {
            fieldRefs[firstBad].current?.focus();
            showToast("Please fix the highlighted fields", "error");
            return;
        }

        setSending(true);
        try {
            const result = await sendMessage({ ...form, name: form.name.trim() });
            setForm(EMPTY_FORM);
            showToast(`Thanks ${result.firstName}, your message is ready to send!`, "success");
        } catch {
            showToast("Something went wrong, please try again", "error");
        } finally {
            setSending(false);
        }
    };

    const inputProps = (field) => ({
        ref: fieldRefs[field],
        name: field,
        value: form[field],
        onChange: update(field),
        className: errors[field] ? "input-error" : "",
    });

    return (
        <Layout
            footerProps={{
                description:
                    "A student-first expense tracker designed to simplify budgeting and make financial management easy.",
                contactLabel: "Contact",
                madeFor: "for students.",
            }}
        >
            <main ref={revealRef}>
                {/* ========== HERO ========== */}
                <section className="contact-hero">
                    <div className="hero-content">
                        <span className="eyebrow">CONTACT US</span>
                        <h1>We'd Love To <span>Hear From You.</span></h1>
                        <p>
                            Have a question, suggestion or feedback? Fill out the form below and we'll get back to
                            you as soon as possible.
                        </p>
                    </div>
                </section>

                {/* ========== CONTACT INFO ========== */}
                <section className="contact-info">
                    {infoCards.map((card) => (
                        <div className="info-card" key={card.title}>
                            <div className="info-icon"><i className={`fa-solid ${card.icon}`}></i></div>
                            <h3>{card.title}</h3>
                            <p>{card.text}</p>
                        </div>
                    ))}
                </section>

                {/* ========== CONTACT FORM ========== */}
                <section className="contact-section">
                    <div className="contact-container">
                        <div className="contact-left">
                            <span className="eyebrow">GET IN TOUCH</span>
                            <h2>Send Us A Message</h2>
                            <p>
                                Whether you've found a bug, have an idea for a new feature, or simply want to say
                                hello, we'd love to hear from you.
                            </p>
                            <ul className="contact-list">
                                {contactPoints.map((point) => (
                                    <li key={point}><i className="fa-solid fa-circle-check"></i> {point}</li>
                                ))}
                            </ul>
                        </div>

                        <div className="contact-right">
                            <form id="contactForm" noValidate onSubmit={handleSubmit}>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label htmlFor="contactName">Full Name</label>
                                        <input type="text" id="contactName" placeholder="Enter your name" {...inputProps("name")} />
                                        <span className="error-text">{errors.name}</span>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="contactEmail">Email Address</label>
                                        <input type="email" id="contactEmail" placeholder="Enter your email" {...inputProps("email")} />
                                        <span className="error-text">{errors.email}</span>
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="contactSubject">Subject</label>
                                    <input type="text" id="contactSubject" placeholder="Enter subject" {...inputProps("subject")} />
                                    <span className="error-text">{errors.subject}</span>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="contactMessage">Your Message</label>
                                    <textarea id="contactMessage" rows={7} placeholder="Write your message..." {...inputProps("message")}></textarea>
                                    <span className="error-text">{errors.message}</span>
                                </div>

                                <button className="btn btn-primary" type="submit" disabled={sending}>
                                    <i className={`fa-solid ${sending ? "fa-spinner fa-spin" : "fa-paper-plane"}`}></i>{" "}
                                    {sending ? "Sending…" : "Send Message"}
                                </button>
                            </form>
                        </div>
                    </div>
                </section>

                {/* ========== FAQ ========== */}
                <section className="faq-section">
                    <div className="section-head">
                        <span className="eyebrow">FAQ</span>
                        <h2>Frequently Asked Questions</h2>
                    </div>

                    <div className="faq-container">
                        {faqs.map((faq) => (
                            <details key={faq.q}>
                                <summary>
                                    {faq.q} <i className="fa-solid fa-plus"></i>
                                </summary>
                                <p>{faq.a}</p>
                            </details>
                        ))}
                    </div>
                </section>

                {/* ========== CTA ========== */}
                <section className="cta">
                    <div className="cta-text">
                        <h2>Start Managing Your Money Smarter.</h2>
                        <p>Join students taking control of their expenses, one honest ledger at a time.</p>
                    </div>
                    <SignupCta className="btn">Create Free Account</SignupCta>
                </section>
            </main>
        </Layout>
    );
}
