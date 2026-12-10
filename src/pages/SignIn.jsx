import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import Captcha from "../components/Captcha.jsx";
import PasswordField from "../components/PasswordField.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { usePageStyles, usePageTitle } from "../hooks/usePageStyles.js";
import { captchaMatches, generateCaptcha } from "../utils/captcha.js";
import formsCss from "../styles/forms.css?inline";
import signinCss from "../styles/signin.css?inline";
import responsiveCss from "../styles/responsive.css?inline";

export default function SignIn() {
    usePageStyles(formsCss, signinCss, responsiveCss);
    usePageTitle("Sign In | Dr. Wallet");

    const { signIn } = useAuth();
    const { showToast } = useToast();
    const navigate = useNavigate();

    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [captchaInput, setCaptchaInput] = useState("");
    const [captcha, setCaptcha] = useState(generateCaptcha);
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const identifierRef = useRef(null);
    const passwordRef = useRef(null);
    const captchaRef = useRef(null);

    // Put the cursor in the first field when the page opens.
    useEffect(() => {
        identifierRef.current?.focus();
    }, []);

    const refreshCaptcha = () => {
        setCaptcha(generateCaptcha());
        setCaptchaInput("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;

        const nextErrors = {};
        if (!identifier.trim()) nextErrors.identifier = "Enter your username or email address";
        if (!password) nextErrors.password = "Enter your password";
        if (!captchaMatches(captcha, captchaInput)) {
            nextErrors.captcha = "Captcha does not match, please try again";
            refreshCaptcha();
        }

        setErrors(nextErrors);
        if (Object.keys(nextErrors).length) {
            const refs = { identifier: identifierRef, password: passwordRef, captcha: captchaRef };
            refs[Object.keys(nextErrors)[0]].current?.focus();
            showToast("Please fix the highlighted fields", "error");
            return;
        }

        setSubmitting(true);
        try {
            await signIn(identifier, password);
            showToast("Successfully logged in!", "success");
            setTimeout(() => navigate("/home"), 1200);
        } catch (err) {
            setErrors({ password: err.message });
            refreshCaptcha();
            passwordRef.current?.focus();
            showToast("Login failed. Please check your details.", "error");
            setSubmitting(false);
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
                        <h1>Welcome back</h1>
                        <p>Sign in to keep tracking your spending.</p>
                    </div>

                    <form id="signinForm" noValidate onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label htmlFor="identifier">Username or Email Address *</label>
                            <input
                                ref={identifierRef}
                                type="text"
                                id="identifier"
                                name="identifier"
                                placeholder="Your username or email"
                                autoComplete="username"
                                value={identifier}
                                onChange={(e) => setIdentifier(e.target.value)}
                                className={errors.identifier ? "input-error" : ""}
                            />
                            <span className="error-text">{errors.identifier}</span>
                        </div>

                        <div className="form-group">
                            <label htmlFor="password">Password *</label>
                            <PasswordField
                                ref={passwordRef}
                                id="password"
                                name="password"
                                placeholder="Your password"
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className={errors.password ? "input-error" : ""}
                            />
                            <span className="error-text">{errors.password}</span>
                            <Link to="/forgot-password" className="forgot-link">Forgot password?</Link>
                        </div>

                        <div className="form-group">
                            <Captcha
                                ref={captchaRef}
                                captcha={captcha}
                                value={captchaInput}
                                onChange={(e) => setCaptchaInput(e.target.value)}
                                onRefresh={refreshCaptcha}
                                error={errors.captcha}
                            />
                        </div>

                        <button type="submit" className="btn btn-primary auth-submit" disabled={submitting}>
                            {submitting ? "Signing in…" : "Sign In"}
                        </button>
                    </form>

                    <p className="auth-switch">
                        Don't have an account? <Link to="/signup">Sign Up</Link>
                    </p>
                </div>
            </main>
        </Layout>
    );
}
