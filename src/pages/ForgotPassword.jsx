import { useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { usePageStyles, usePageTitle } from "../hooks/usePageStyles.js";
import { EMAIL_RE } from "../utils/validators.js";
import formsCss from "../styles/forms.css?inline";
import signinCss from "../styles/signin.css?inline";
import responsiveCss from "../styles/responsive.css?inline";

/** Step 1 of "forgot password": we email a link that opens /reset-password. */
export default function ForgotPassword() {
    usePageStyles(formsCss, signinCss, responsiveCss);
    usePageTitle("Forgot Password | Dr. Wallet");

    const { sendPasswordReset } = useAuth();
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [sending, setSending] = useState(false);
    const [sentTo, setSentTo] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (sending) return;
        if (!EMAIL_RE.test(email.trim())) {
            setError("Enter the email address you signed up with");
            return;
        }
        setSending(true);
        setError("");
        try {
            await sendPasswordReset(email);
            setSentTo(email.trim().toLowerCase());
        } catch (err) {
            setError(
                err.message.startsWith("Too many")
                    ? "We've sent too many emails recently. Please try again in about an hour."
                    : err.message
            );
        } finally {
            setSending(false);
        }
    };

    return (
        <Layout footer={false}>
            <main className="auth-wrap">
                <div className="auth-card signin-card">
                    <div className="auth-head">
                        <Link to="/home" className="logo">
                            <i className="fa-solid fa-wallet"></i>
                            <span>Dr. Wallet</span>
                        </Link>
                        <h1>Forgot password?</h1>
                        <p>
                            {sentTo
                                ? "Check your inbox."
                                : "Enter your email and we'll send you a link to set a new password."}
                        </p>
                    </div>

                    {sentTo ? (
                        <div role="status">
                            <p style={{ lineHeight: 1.6 }}>
                                If an account exists for <strong>{sentTo}</strong>, a reset link is on its way. Open it on
                                this device to choose a new password. It can take a minute; check your spam folder too.
                            </p>
                            <button type="button" className="btn btn-ghost auth-submit" onClick={() => setSentTo("")}>
                                Use a different email
                            </button>
                        </div>
                    ) : (
                        <form noValidate onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label htmlFor="resetEmail">Email Address *</label>
                                <input
                                    type="email"
                                    id="resetEmail"
                                    placeholder="you@example.com"
                                    autoComplete="email"
                                    autoFocus
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className={error ? "input-error" : ""}
                                />
                                <span className="error-text" aria-live="polite">{error}</span>
                            </div>
                            <button type="submit" className="btn btn-primary auth-submit" disabled={sending}>
                                {sending ? "Sending…" : "Send reset link"}
                            </button>
                        </form>
                    )}

                    <p className="auth-switch">
                        Remembered it? <Link to="/signin">Back to Sign In</Link>
                    </p>
                </div>
            </main>
        </Layout>
    );
}
