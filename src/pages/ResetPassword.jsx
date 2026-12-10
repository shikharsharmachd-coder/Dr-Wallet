import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import PasswordField from "../components/PasswordField.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { usePageStyles, usePageTitle } from "../hooks/usePageStyles.js";
import formsCss from "../styles/forms.css?inline";
import signinCss from "../styles/signin.css?inline";
import responsiveCss from "../styles/responsive.css?inline";

/**
 * Step 2 of "forgot password". The emailed link brings the user here,
 * and Supabase logs them in from the link automatically, so we only
 * need to ask for the new password.
 */
export default function ResetPassword() {
    usePageStyles(formsCss, signinCss, responsiveCss);
    usePageTitle("Set New Password | Dr. Wallet");

    const { session, ready, setNewPassword } = useAuth();
    const { showToast } = useToast();
    const navigate = useNavigate();

    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);

    // The link may carry an error, e.g. when it has expired or was already used.
    const linkError = new URLSearchParams(window.location.hash.slice(1)).get("error_description");

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (saving) return;
        const errs = {};
        if (password.length < 8) errs.password = "Password must be at least 8 characters";
        if (confirm !== password) errs.confirm = "Passwords do not match";
        setErrors(errs);
        if (Object.keys(errs).length) return;

        setSaving(true);
        try {
            await setNewPassword(password);
            showToast("Password updated! You're signed in.", "success");
            navigate("/dashboard");
        } catch (err) {
            setErrors({ password: err.message });
            setSaving(false);
        }
    };

    let body;
    if (!ready) {
        body = <p role="status">Checking your reset link…</p>;
    } else if (!session) {
        body = (
            <div role="alert">
                <p style={{ lineHeight: 1.6 }}>
                    {linkError ? `${linkError.replace(/\+/g, " ")}. ` : ""}
                    This reset link is invalid or has expired. Links work once, for a limited time.
                </p>
                <Link to="/forgot-password" className="btn btn-primary auth-submit">
                    Send a new link
                </Link>
            </div>
        );
    } else {
        body = (
            <form noValidate onSubmit={handleSubmit}>
                <p style={{ marginBottom: 16 }}>
                    Setting a new password for <strong>{session.email}</strong>
                </p>
                <div className="form-group">
                    <label htmlFor="newPassword">New Password *</label>
                    <PasswordField
                        id="newPassword"
                        placeholder="At least 8 characters"
                        autoComplete="new-password"
                        autoFocus
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={errors.password ? "input-error" : ""}
                    />
                    <span className="error-text">{errors.password}</span>
                </div>
                <div className="form-group">
                    <label htmlFor="confirmNewPassword">Confirm New Password *</label>
                    <PasswordField
                        id="confirmNewPassword"
                        placeholder="Type it again"
                        autoComplete="new-password"
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        className={errors.confirm ? "input-error" : ""}
                    />
                    <span className="error-text">{errors.confirm}</span>
                </div>
                <button type="submit" className="btn btn-primary auth-submit" disabled={saving}>
                    {saving ? "Saving…" : "Save new password"}
                </button>
            </form>
        );
    }

    return (
        <Layout footer={false}>
            <main className="auth-wrap">
                <div className="auth-card signin-card">
                    <div className="auth-head">
                        <Link to="/home" className="logo">
                            <i className="fa-solid fa-wallet"></i>
                            <span>Dr. Wallet</span>
                        </Link>
                        <h1>Set a new password</h1>
                        <p>Choose a password you don't use on any other site.</p>
                    </div>
                    {body}
                </div>
            </main>
        </Layout>
    );
}
