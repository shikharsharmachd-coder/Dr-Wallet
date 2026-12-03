import { forwardRef } from "react";

/**
 * Captcha widget: the distorted code, a refresh button and the answer input.
 * The parent owns the captcha object (from generateCaptcha) and the input value.
 */
const Captcha = forwardRef(function Captcha({ captcha, value, onChange, onRefresh, error }, inputRef) {
    return (
        <>
            <label>Captcha *</label>
            <div className="captcha-row">
                <div className="captcha-box">
                    {captcha.letters.map((l, i) => (
                        <span key={i} style={l.style}>{l.char}</span>
                    ))}
                </div>
                <button type="button" className="captcha-refresh" aria-label="Refresh captcha" onClick={onRefresh}>
                    <i className="fa-solid fa-rotate"></i>
                </button>
            </div>
            <input
                ref={inputRef}
                type="text"
                name="captcha"
                placeholder="Enter the code shown above"
                autoComplete="off"
                value={value}
                onChange={onChange}
                className={error ? "input-error" : ""}
            />
            <span className="error-text">{error}</span>
        </>
    );
});

export default Captcha;
