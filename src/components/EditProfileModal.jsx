import { useState } from "react";
import Modal from "./Modal.jsx";
import { useAuth, useUsernameTaken } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { PHONE_RE, PINCODE_RE, USERNAME_RE } from "../utils/validators.js";

export default function EditProfileModal({ onClose }) {
    const { session, getAccount, updateProfile } = useAuth();
    const { showToast } = useToast();
    const user = getAccount() || {};

    const [form, setForm] = useState({
        name: user.name || "",
        username: user.username || "",
        displayPreference: user.displayPreference || "name",
        phone: user.phone || "",
        pincode: user.pincode || "",
        college: user.college || "",
        studentClass: user.studentClass || "",
    });
    const [errors, setErrors] = useState({});

    const enteredUsername = form.username.trim();
    const hasUsername = Boolean(enteredUsername || user.username);
    const liveUsernameTaken = useUsernameTaken(enteredUsername, session.id);

    const update = (field) => (e) => {
        const value = e.target.value;
        setForm((f) => {
            const next = { ...f, [field]: value };
            // If there is no username any more, fall back to showing the name.
            if (field === "username" && !value.trim() && !user.username && next.displayPreference === "username") {
                next.displayPreference = "name";
            }
            return next;
        });
    };

    const handleSubmit = async (e, close) => {
        e.preventDefault();
        const nextErrors = {};

        if (enteredUsername && !USERNAME_RE.test(enteredUsername)) {
            nextErrors.username = "Use 3–30 letters, numbers, or underscores";
        } else if (liveUsernameTaken) {
            nextErrors.username = "That username is already taken";
        }
        if (!PHONE_RE.test(form.phone.trim())) nextErrors.phone = "Enter a valid 10-digit mobile number";
        if (!PINCODE_RE.test(form.pincode.trim())) nextErrors.pincode = "Enter a valid 6-digit pincode";

        setErrors(nextErrors);
        if (Object.keys(nextErrors).length) return;

        try {
            await updateProfile({
                name: form.name.trim(),
                username: enteredUsername || user.username || "",
                displayPreference: form.displayPreference,
                phone: form.phone.trim(),
                pincode: form.pincode.trim(),
                college: form.college.trim(),
                studentClass: form.studentClass.trim(),
            });
        } catch (err) {
            setErrors({ username: err.message });
            showToast(err.message, "error");
            return;
        }

        close();
        showToast("Profile updated successfully", "success");
    };

    const usernameError = errors.username || (liveUsernameTaken ? "That username is already taken" : "");

    return (
        <Modal onClose={onClose}>
            {(close) => (
                <div className="modal-box">
                    <div className="modal-head">
                        <h3>Edit Profile</h3>
                        <button type="button" className="modal-close" onClick={close}>
                            <i className="fa-solid fa-xmark"></i>
                        </button>
                    </div>

                    <form onSubmit={(e) => handleSubmit(e, close)}>
                        <div className="form-group">
                            <label>Full Name</label>
                            <input type="text" name="name" value={form.name} onChange={update("name")} required />
                        </div>

                        <div className="form-group">
                            <label>Username <span className="optional-tag">(optional)</span></label>
                            <input
                                type="text"
                                name="username"
                                value={form.username}
                                onChange={update("username")}
                                placeholder="3–30 letters, numbers, or underscores"
                                maxLength={30}
                                autoComplete="username"
                                className={usernameError ? "input-error" : ""}
                            />
                            <span className="error-text" aria-live="polite">{usernameError}</span>
                        </div>

                        <div className="form-group">
                            <span className="display-choice-heading">Show on dashboard and profile</span>
                            <label className="display-choice">
                                <input
                                    type="radio"
                                    name="displayPreference"
                                    value="name"
                                    checked={form.displayPreference === "name"}
                                    onChange={update("displayPreference")}
                                />
                                <span>Display name</span>
                            </label>
                            <label className={`display-choice${hasUsername ? "" : " disabled"}`}>
                                <input
                                    type="radio"
                                    name="displayPreference"
                                    value="username"
                                    checked={form.displayPreference === "username"}
                                    onChange={update("displayPreference")}
                                    disabled={!hasUsername}
                                />
                                <span>Username{user.username ? "" : " (not set)"}</span>
                            </label>
                        </div>

                        <div className="form-group">
                            <label>Phone Number</label>
                            <input type="tel" name="phone" value={form.phone} onChange={update("phone")} required />
                            <span className="error-text">{errors.phone}</span>
                        </div>

                        <div className="form-group">
                            <label>Pincode</label>
                            <input type="text" name="pincode" value={form.pincode} onChange={update("pincode")} required />
                            <span className="error-text">{errors.pincode}</span>
                        </div>

                        <div className="form-group">
                            <label>College / School <span className="optional-tag">(optional)</span></label>
                            <input type="text" name="college" value={form.college} onChange={update("college")} />
                        </div>

                        <div className="form-group">
                            <label>Class <span className="optional-tag">(optional)</span></label>
                            <input type="text" name="studentClass" value={form.studentClass} onChange={update("studentClass")} />
                        </div>

                        <div className="modal-actions">
                            <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
                            <button type="submit" className="btn btn-primary">Save Changes</button>
                        </div>
                    </form>
                </div>
            )}
        </Modal>
    );
}
