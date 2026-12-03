import { useEffect, useRef, useState } from "react";
import Modal from "../Modal.jsx";

export default function BudgetModal({ prefill, onSave, onClose }) {
    const [value, setValue] = useState(prefill ? String(prefill) : "");
    const [error, setError] = useState("");
    const inputRef = useRef(null);

    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    return (
        <Modal onClose={onClose}>
            {(close) => (
                <div className="modal-box">
                    <div className="modal-head">
                        <h3>{prefill ? "Edit" : "Set"} Your Budget</h3>
                        <button type="button" className="modal-close" onClick={close}>
                            <i className="fa-solid fa-xmark"></i>
                        </button>
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            const amount = Number(value);
                            if (!amount || amount <= 0) {
                                setError("Enter a valid amount");
                                inputRef.current?.focus();
                                return;
                            }
                            onSave(amount);
                            close();
                        }}
                    >
                        <div className="form-group">
                            <label>Budget for {new Date().toLocaleDateString("en-US", { month: "long" })} (₹)</label>
                            <input
                                ref={inputRef}
                                type="number"
                                name="budgetAmount"
                                min="1"
                                step="1"
                                placeholder="e.g. 12000"
                                value={value}
                                onChange={(e) => setValue(e.target.value)}
                            />
                            <span className="error-text">{error}</span>
                        </div>

                        <div className="modal-actions">
                            <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
                            <button type="submit" className="btn btn-primary">Save</button>
                        </div>
                    </form>
                </div>
            )}
        </Modal>
    );
}
