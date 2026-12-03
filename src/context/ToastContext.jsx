import { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastContext = createContext(null);

const ICONS = {
    success: "fa-circle-check",
    error: "fa-circle-exclamation",
    info: "fa-circle-info",
    warning: "fa-triangle-exclamation",
};

/**
 * Toast notifications.
 * showToast(message, type, { duration, action: { label, onClick } })
 */
export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const nextId = useRef(1);
    const timers = useRef({});

    const dismiss = useCallback((id) => {
        clearTimeout(timers.current[id]);
        delete timers.current[id];
        setToasts((list) => list.map((t) => (t.id === id ? { ...t, hiding: true } : t)));
        setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 300);
    }, []);

    const showToast = useCallback(
        (message, type = "success", options = {}) => {
            const id = nextId.current++;
            setToasts((list) => [...list, { id, message, type, action: options.action, hiding: false }]);
            timers.current[id] = setTimeout(() => dismiss(id), options.duration || 3200);
            return id;
        },
        [dismiss]
    );

    return (
        <ToastContext.Provider value={{ showToast, dismissToast: dismiss }}>
            {children}
            <div id="toast-container">
                {toasts.map((t) => (
                    <div
                        key={t.id}
                        className={`toast ${t.type}${t.action ? " undo-toast" : ""}${t.hiding ? " hide" : ""}`}
                    >
                        <i className={`fa-solid ${ICONS[t.type] || ICONS.success}`}></i>
                        <span>{t.message}</span>
                        {t.action && (
                            <button
                                type="button"
                                className="toast-undo-btn"
                                onClick={() => {
                                    t.action.onClick();
                                    dismiss(t.id);
                                }}
                            >
                                {t.action.label}
                            </button>
                        )}
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    return useContext(ToastContext);
}
