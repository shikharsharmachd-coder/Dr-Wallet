import { useState } from "react";
import Modal from "../Modal.jsx";
import { formatDateInput } from "../../utils/dashboard.js";

/** onDelete is optional: the phone layout passes it, since its list has no delete buttons. */
export default function ExpenseEditModal({ expense, onSave, onClose, onDelete }) {
    const [form, setForm] = useState({
        item: expense.item,
        amount: String(Number(expense.amount)),
        date: formatDateInput(expense.date),
    });
    const [errors, setErrors] = useState({});

    const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

    const handleSubmit = (e, close) => {
        e.preventDefault();
        const item = form.item.trim();
        const amount = Number(form.amount);
        const errs = {};

        if (item.length < 2) errs.item = "Enter an item name";
        if (!Number.isFinite(amount) || amount <= 0) errs.amount = "Enter an amount greater than zero";
        if (!form.date || Number.isNaN(new Date(`${form.date}T12:00:00`).getTime())) errs.date = "Choose a valid date";
        setErrors(errs);
        if (Object.keys(errs).length) return;

        onSave({ item, amount, dateValue: form.date });
        close();
    };

    return (
        <Modal onClose={onClose}>
            {(close) => (
                <div className="modal-box">
                    <div className="modal-head">
                        <h3>Edit Expense</h3>
                        <button type="button" className="modal-close" aria-label="Close" onClick={close}>
                            <i className="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                    <form noValidate onSubmit={(e) => handleSubmit(e, close)}>
                        <div className="form-group">
                            <label htmlFor="editExpenseItem">Item</label>
                            <input type="text" id="editExpenseItem" maxLength={100} value={form.item} onChange={set("item")} />
                            <span className="error-text">{errors.item}</span>
                        </div>
                        <div className="form-group">
                            <label htmlFor="editExpenseAmount">Amount (₹)</label>
                            <input type="number" id="editExpenseAmount" min="1" step="1" value={form.amount} onChange={set("amount")} />
                            <span className="error-text">{errors.amount}</span>
                        </div>
                        <div className="form-group">
                            <label htmlFor="editExpenseDate">Date</label>
                            <input type="date" id="editExpenseDate" value={form.date} onChange={set("date")} />
                            <span className="error-text">{errors.date}</span>
                        </div>
                        <div className="modal-actions">
                            <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
                            <button type="submit" className="btn btn-primary">Save Changes</button>
                        </div>
                        {onDelete && (
                            <button
                                type="button"
                                className="btn btn-ghost expense-delete-btn"
                                onClick={() => {
                                    close();
                                    onDelete(expense.id);
                                }}
                            >
                                <i className="fa-solid fa-trash"></i> Delete this spend
                            </button>
                        )}
                    </form>
                </div>
            )}
        </Modal>
    );
}
