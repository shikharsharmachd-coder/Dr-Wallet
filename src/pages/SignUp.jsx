import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import Captcha from "../components/Captcha.jsx";
import PasswordField from "../components/PasswordField.jsx";
import { useAuth, useUsernameTaken } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { usePageStyles, usePageTitle } from "../hooks/usePageStyles.js";
import { captchaMatches, generateCaptcha } from "../utils/captcha.js";
import { EMAIL_RE, NAME_RE, PHONE_RE, PINCODE_RE, USERNAME_RE } from "../utils/validators.js";
import formsCss from "../styles/forms.css?inline";
import signupCss from "../styles/signup.css?inline";
import responsiveCss from "../styles/responsive.css?inline";

const EMPTY_FORM = {
    name: "",
    username: "",
    email: "",
    phone: "",
    pincode: "",
    password: "",
    confirmPassword: "",
    college: "",
    studentClass: "",
};

// Order matters: the first field with an error gets focus.
const FIELD_ORDER = ["name", "username", "email", "phone", "pincode", "password", "confirmPassword", "captcha"];

export default function SignUp() {
    usePageStyles(formsCss, signupCss, responsiveCss);
    usePageTitle("Sign Up | Dr. Wallet");

    const { signUp } = useAuth();
    const { showToast } = useToast();
    const navigate = useNavigate();

    const [form, setForm] = useState(EMPTY_FORM);
    const [captcha, setCaptcha] = useState(generateCaptcha);
    const [captchaInput, setCaptchaInput] = useState("");
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const usernameTaken = useUsernameTaken(form.username); // asks the server as you type

    // One ref per field, so we can focus the first one with a problem.
    const refs = useRef({});
    const setRef = (field) => (el) => {
        refs.current[field] = el;
    };

    useEffect(() => {
        refs.current.name?.focus();
    }, []);

    const update = (field) => (e) => {
        const value = e.target.value;
        setForm((f) => ({ ...f, [field]: value }));

        // Clear the old message while typing; the live check below shows "taken".
        if (field === "username") setErrors((errs) => ({ ...errs, username: "" }));
    };

    const refreshCaptcha = () => {
        setCaptcha(generateCaptcha());
        setCaptchaInput("");
    };

    const validate = () => {
        const errs = {};
        const name = form.name.trim();
        const username = form.username.trim();

        if (name.length < 3 || !NAME_RE.test(name)) errs.name = "Please enter your full name";
        if (!USERNAME_RE.test(username)) errs.username = "Use 3–30 letters, numbers, or underscores";
        else if (usernameTaken) errs.username = "That username is already taken";
        if (!EMAIL_RE.test(form.email.trim())) errs.email = "Enter a valid email address";
        if (!PHONE_RE.test(form.phone.trim())) errs.phone = "Enter a valid 10-digit mobile number";
        if (!PINCODE_RE.test(form.pincode.trim())) errs.pincode = "Enter a valid 6-digit pincode";
        if (form.password.length < 8) errs.password = "Password must be at least 8 characters";
        if (form.confirmPassword !== form.password || form.confirmPassword === "") {
            errs.confirmPassword = "Passwords do not match";
        }
        if (!captchaMatches(captcha, captchaInput)) {
            errs.captcha = "Captcha does not match, please try again";
        }
        return errs;
    };

    const failWith = (errs) => {
        setErrors(errs);
        const first = FIELD_ORDER.find((f) => errs[f]);
        if (first) refs.current[first]?.focus();
        showToast("Please fix the highlighted fields", "error");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;

        const errs = validate();
        if (errs.captcha) refreshCaptcha();
        if (Object.keys(errs).length) {
            failWith(errs);
            return;
        }

        const newUser = {
            name: form.name.trim(),
            username: form.username.trim(),
            email: form.email.trim().toLowerCase(),
            phone: form.phone.trim(),
            pincode: form.pincode.trim(),
            password: form.password,
            college: form.college.trim(),
            studentClass: form.studentClass.trim(),
        };

        setSubmitting(true);
        try {
            await signUp(newUser);
            setErrors({});
            showToast(`Welcome, ${newUser.name.split(" ")[0]}! Taking you to your dashboard…`, "success");
            setTimeout(() => navigate("/home"), 1200);
        } catch (err) {
            setSubmitting(false);
            refreshCaptcha();
            failWith({ [err.field]: err.message });
        }
    };

    const field = (name) => ({
        ref: setRef(name),
        id: name,
        name,
        value: form[name],
        onChange: update(name),
        className: errors[name] ? "input-error" : "",
    });

    return (
        <Layout footer={false}>
            <main className="auth-wrap">
                <div className="auth-card signup-card">
                    <div className="auth-head">
                        <Link to="/home" className="logo">
                            <i className="fa-solid fa-wallet"></i>
                            <span>Dr. Wallet</span>
                        </Link>
                        <h1>Create your account</h1>
                        <p>Takes less than two minutes. Free forever for students.</p>
                    </div>

                    <form id="signupForm" noValidate onSubmit={handleSubmit}>
                        <div className="form-grid">
                            <div className="form-group full">
                                <label htmlFor="name">Full Name *</label>
                                <input type="text" placeholder="e.g. Sukbir Singh Badal" autoComplete="name" {...field("name")} />
                                <span className="error-text">{errors.name}</span>
                            </div>

                            <div className="form-group full">
                                <label htmlFor="username">Username *</label>
                                <input
                                    type="text"
                                    placeholder="Choose a unique username"
                                    autoComplete="username"
                                    maxLength={30}
                                    aria-describedby="usernameError"
                                    {...field("username")}
                                />
                                <span className="error-text" id="usernameError" aria-live="polite">{errors.username || (usernameTaken ? "That username is already taken" : "")}</span>
                            </div>

                            <div className="form-group full">
                                <label htmlFor="email">Email Address *</label>
                                <input type="email" placeholder="you@example.com" autoComplete="email" {...field("email")} />
                                <span className="error-text">{errors.email}</span>
                            </div>

                            <div className="form-group">
                                <label htmlFor="phone">Phone Number *</label>
                                <input type="tel" placeholder="10-digit mobile number" autoComplete="tel" maxLength={10} {...field("phone")} />
                                <span className="error-text">{errors.phone}</span>
                            </div>

                            <div className="form-group">
                                <label htmlFor="pincode">Pincode *</label>
                                <input type="text" placeholder="6-digit pincode" maxLength={6} {...field("pincode")} />
                                <span className="error-text">{errors.pincode}</span>
                            </div>

                            <div className="form-group">
                                <label htmlFor="password">Password *</label>
                                <PasswordField placeholder="At least 8 characters" autoComplete="new-password" {...field("password")} />
                                <span className="error-text">{errors.password}</span>
                            </div>

                            <div className="form-group">
                                <label htmlFor="confirmPassword">Confirm Password *</label>
                                <PasswordField placeholder="Re-enter password" autoComplete="new-password" {...field("confirmPassword")} />
                                <span className="error-text">{errors.confirmPassword}</span>
                            </div>

                            <div className="form-group full">
                                <Captcha
                                    ref={setRef("captcha")}
                                    captcha={captcha}
                                    value={captchaInput}
                                    onChange={(e) => setCaptchaInput(e.target.value)}
                                    onRefresh={refreshCaptcha}
                                    error={errors.captcha}
                                />
                            </div>

                            <div className="section-divider">Optional details</div>

                            <div className="form-group">
                                <label htmlFor="college">College / School <span className="optional-tag">(optional)</span></label>
                                <input type="text" placeholder="e.g. Chitkara University" {...field("college")} />
                            </div>

                            <div className="form-group">
                                <label htmlFor="studentClass">Class <span className="optional-tag">(optional)</span></label>
                                <input type="text" placeholder="e.g. 2nd Year / Class 12" {...field("studentClass")} />
                            </div>
                        </div>

                        <button type="submit" className="btn btn-primary auth-submit" disabled={submitting}>
                            {submitting ? "Creating account…" : "Create Account"}
                        </button>
                    </form>

                    <p className="auth-switch">
                        Already have an account? <Link to="/signin">Sign In</Link>
                    </p>
                </div>
            </main>
        </Layout>
    );
}
