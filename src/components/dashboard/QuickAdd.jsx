import { useRef, useState } from "react";
import { useToast } from "../../context/ToastContext.jsx";
import { detectCategory } from "../../utils/dashboard.js";

/** "Add an Expense" form — guesses the category while you type. */
export default function QuickAdd({ onAdd }) {
    const { showToast } = useToast();
    const [item, setItem] = useState("");
    const [price, setPrice] = useState("");

    // useRef → focus the input again after adding, or when something is missing.
    const itemRef = useRef(null);
    const priceRef = useRef(null);

    const trimmed = item.trim();
    const category = trimmed.length >= 2 ? detectCategory(trimmed) : null;

    const handleSubmit = (e) => {
        e.preventDefault();
        const amount = Number(price);

        if (trimmed.length < 2) {
            showToast("Tell us what you bought first", "error");
            itemRef.current.focus();
            return;
        }
        if (!amount || amount <= 0) {
            showToast("Enter a valid amount", "error");
            priceRef.current.focus();
            return;
        }

        onAdd(trimmed, amount);
        setItem("");
        setPrice("");
        itemRef.current.focus();
    };

    return (
        <form className="quickadd-card" noValidate onSubmit={handleSubmit}>
            <h3>Add an Expense</h3>
            <p>Type what you bought — we'll figure out the category.</p>

            <div className="quickadd-row">
                <div className="form-group quickadd-item-field">
                    <label htmlFor="itemInput">What did you buy?</label>
                    <input
                        ref={itemRef}
                        type="text"
                        id="itemInput"
                        placeholder="e.g. Coffee, Bus fare, Notebook"
                        autoComplete="off"
                        value={item}
                        onChange={(e) => setItem(e.target.value)}
                    />
                    <span className={`quickadd-preview${category ? " show" : ""}`} style={{ color: category?.color }}>
                        {category && <i className={`fa-solid ${category.icon}`}></i>}
                    </span>
                    <span className={`quickadd-category-tag${category ? " show" : ""}`}>{category?.name}</span>
                </div>

                <div className="form-group quickadd-price-field">
                    <label htmlFor="priceInput">Amount (₹)</label>
                    <input
                        ref={priceRef}
                        type="number"
                        id="priceInput"
                        placeholder="0"
                        min="0"
                        step="1"
                        inputMode="decimal"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                    />
                </div>

                <button type="submit" className="btn btn-primary quickadd-submit">
                    <i className="fa-solid fa-plus"></i> Add
                </button>
            </div>
        </form>
    );
}
