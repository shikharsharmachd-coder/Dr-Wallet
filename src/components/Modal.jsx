import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Animated modal overlay (uses the .modal-overlay / .open styles).
 * Call the `close` function passed to children to animate out,
 * then `onClose` runs once the animation is finished.
 */
export default function Modal({ onClose, className = "", children, closeDelay = 250, ...rest }) {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const frame = requestAnimationFrame(() => setOpen(true));
        return () => cancelAnimationFrame(frame);
    }, []);

    const close = () => {
        setOpen(false);
        setTimeout(onClose, closeDelay);
    };

    return createPortal(
        <div
            className={`modal-overlay ${className}${open ? " open" : ""}`}
            onClick={(e) => {
                if (e.target === e.currentTarget) close();
            }}
            {...rest}
        >
            {typeof children === "function" ? children(close) : children}
        </div>,
        document.body
    );
}
