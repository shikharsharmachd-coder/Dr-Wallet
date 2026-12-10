import { useState } from "react";
import Modal from "./Modal.jsx";
import PasswordField from "./PasswordField.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export default function ChangePasswordModal({ onClose }) {
    const { changePassword } = useAuth();
    const { showToast } = useToast();
    const [form, setForm] = useState({ current: "", next: "", confirm: "" });
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);

    const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

    const handleSubmit = async (e, close) => {
        e.preventDefault();
        if (saving) return;
        const errs = {};
        if (!form.current) errs.current = "Enter your current password";
        if (form.next.length < 8) errs.next = "Password must be at least 8 characters";
        else if (form.next === form.current) errs.next = "New password must be different from your current one";
        if (form.confirm !== form.next) errs.confirm = "Passwords do not match";
        setErrors(errs);
        if (Object.keys(errs).length) return;

        setSaving(true);
        try {
            await changePassword(form.current, form.next);
            close();
            showToast("Password changed successfully", "success");
        } catch (err) {
            setErrors({ [err.field || "next"]: err.message });
            setSaving(false);
        }
    };

    const field = (name, label, autoComplete, placeholder) => (
        <div className="form-group">
            <label htmlFor={`pw-${name}`}>{label}</label>
            <PasswordField
                id={`pw-${name}`}
                autoComplete={autoComplete}
                placeholder={placeholder}
                value={form[name]}
                onChange={set(name)}
                className={errors[name] ? "input-error" : ""}
            />
            <span className="error-text" aria-live="polite">{errors[name]}</span>
        </div>
    );

    return (
        <Modal onClose={onClose}>
            {(close) => (
                <div className="modal-box">
                    <div className="modal-head">
                        <h3>Change Password</h3>
                        <button type="button" className="modal-close" onClick={close}>
                            <i className="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                    <form noValidate onSubmit={(e) => handleSubmit(e, close)}>
                        {field("current", "Current Password", "current-password", "Your current password")}
                        {field("next", "New Password", "new-password", "At least 8 characters")}
                        {field("confirm", "Confirm New Password", "new-password", "Type it again")}
                        <div className="modal-actions">
                            <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
                            <button type="submit" className="btn btn-primary" disabled={saving}>
                                {saving ? "Saving…" : "Change Password"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </Modal>
    );
}
