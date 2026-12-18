import Modal from "./Modal.jsx";
import { useIsPhone } from "../hooks/useIsPhone.js";

/**
 * A pop-up that is a centred card on laptops and a slide-up
 * sheet on phones. `children` gets the animated `close` function.
 */
export default function Sheet({ title, subtitle, onClose, children, wide = false }) {
    const isPhone = useIsPhone();
    return (
        <Modal onClose={onClose} className={isPhone ? "mw-sheet-overlay" : ""} closeDelay={isPhone ? 300 : 250}>
            {(close) => (
                <div className={`modal-box mw-modal${isPhone ? " mw-sheet" : ""}${wide ? " mw-modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
                    <div className="mw-modal-head">
                        <div>
                            <h3>{title}</h3>
                            {subtitle && <p>{subtitle}</p>}
                        </div>
                        <button type="button" className="modal-close" aria-label="Close" onClick={close}>
                            <i className="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                    {children(close)}
                </div>
            )}
        </Modal>
    );
}
