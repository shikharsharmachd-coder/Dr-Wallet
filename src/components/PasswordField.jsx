import { forwardRef, useState } from "react";

/** Password input with a show/hide eye button. */
const PasswordField = forwardRef(function PasswordField({ className = "", ...inputProps }, ref) {
    const [visible, setVisible] = useState(false);

    return (
        <div className="password-field">
            <input ref={ref} type={visible ? "text" : "password"} className={className} {...inputProps} />
            <button type="button" className="toggle-password" onClick={() => setVisible((v) => !v)}>
                <i className={`fa-solid ${visible ? "fa-eye-slash" : "fa-eye"}`}></i>
            </button>
        </div>
    );
});

export default PasswordField;
