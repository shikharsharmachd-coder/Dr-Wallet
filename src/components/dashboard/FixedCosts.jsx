import { useEffect, useRef, useState } from "react";
import Modal from "../Modal.jsx";
import { FIXED_COST_CATEGORIES, FIXED_COST_ICONS } from "../../data/categories.js";
import { fixedCostDueCopy, getCurrentMonthKey, inr, sumAmounts } from "../../utils/dashboard.js";

/* ---------- one row ---------- */

function FixedCostRow({ cost, monthKey, actions }) {
    const isPaid = cost.paidMonth === monthKey;
    return (
        <article className={`fixed-cost-row ${actions ? "" : "fixed-cost-preview-row"}`}>
            <div className="fixed-cost-icon">
                <i className={`fa-solid ${FIXED_COST_ICONS[cost.category] || "fa-receipt"}`}></i>
            </div>
            <div className="fixed-cost-info">
                <strong>{cost.name}</strong>
                <span>{cost.category} · {fixedCostDueCopy(cost, monthKey)}</span>
            </div>
            <strong className="fixed-cost-amount">₹{inr(cost.amount)}</strong>
            {actions && (
                <div className="fixed-cost-row-actions">
                    <button
                        type="button"
                        className={`fixed-cost-paid ${isPaid ? "is-paid" : ""}`}
                        aria-label={`${isPaid ? "Mark unpaid" : "Mark paid"}: ${cost.name}`}
                        onClick={() => actions.onTogglePaid(cost.id)}
                    >
                        <i className="fa-solid fa-check"></i>
                        {isPaid ? "Paid" : "Mark paid"}
                    </button>
                    <button type="button" className="fixed-cost-edit" aria-label={`Edit ${cost.name}`} onClick={() => actions.onEdit(cost)}>
                        <i className="fa-solid fa-pen"></i>
                    </button>
                    <button type="button" className="fixed-cost-delete" aria-label={`Remove ${cost.name}`} onClick={() => actions.onDelete(cost)}>
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>
            )}
        </article>
    );
}

/* ---------- the card on the dashboard ---------- */

export function FixedCostsCard({ fixedCosts, onAdd, onManage }) {
    const monthKey = getCurrentMonthKey();
    const preview = fixedCosts[0];

    return (
        <div className="fixed-cost-card">
            <div className="fixed-cost-head">
                <div>
                    <span className="fixed-cost-eyebrow"><i className="fa-solid fa-shield-heart"></i> PROTECT YOUR ESSENTIALS</span>
                    <h3>Fixed monthly costs</h3>
                    <p>Set aside first. Keep them out of your everyday spending.</p>
                </div>
                <button type="button" className="fixed-cost-add" onClick={onAdd}>
                    <i className="fa-solid fa-plus"></i><span>Add cost</span>
                </button>
            </div>

            <div className="fixed-cost-total">
                <strong>₹{inr(sumAmounts(fixedCosts))}</strong>
                <span>reserved each month</span>
            </div>

            {preview ? (
                <div className="fixed-cost-preview">
                    <FixedCostRow cost={preview} monthKey={monthKey} />
                    <button
                        type="button"
                        className="fixed-cost-view-all"
                        aria-label={`Manage all ${fixedCosts.length} monthly costs`}
                        onClick={onManage}
                    >
                        <i className="fa-solid fa-layer-group"></i>
                        <span>{fixedCosts.length > 1 ? `View all ${fixedCosts.length}` : "Manage cost"}</span>
                        <i className="fa-solid fa-arrow-up-right-from-square"></i>
                    </button>
                </div>
            ) : (
                <div className="fixed-cost-empty">
                    <div className="fixed-cost-empty-icon"><i className="fa-solid fa-house-circle-check"></i></div>
                    <div className="fixed-cost-empty-copy">
                        <strong>Give your essentials their own place.</strong>
                        <span>
                            Add rent, PG or hostel fees, utilities, and other monthly costs. They’ll be set aside
                            before your everyday spending is calculated.
                        </span>
                    </div>
                    <div className="fixed-cost-examples">
                        {["Rent / PG", "Hostel", "Utilities"].map((x) => <span key={x}>{x}</span>)}
                    </div>
                </div>
            )}

            <div className="fixed-cost-footnote">
                <i className="fa-solid fa-lock"></i>
                <span>Reserved separately from your daily ledger</span>
            </div>
        </div>
    );
}

/* ---------- "view all" manager modal ---------- */

export function FixedCostManager({ fixedCosts, onClose, onAdd, onEdit, onTogglePaid, onDelete }) {
    const monthKey = getCurrentMonthKey();
    const closeRef = useRef(null);

    // Lock page scroll and let Escape close the manager while it is open.
    useEffect(() => {
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKeydown = (e) => {
            if (e.key === "Escape") closeRef.current?.();
        };
        document.addEventListener("keydown", onKeydown);
        return () => {
            document.body.style.overflow = previous;
            document.removeEventListener("keydown", onKeydown);
        };
    }, []);

    return (
        <Modal onClose={onClose} className="fixed-cost-manager-overlay" closeDelay={220} role="presentation">
            {(close) => {
                closeRef.current = close;
                return (
                    <section className="fixed-cost-manager-modal" role="dialog" aria-modal="true" aria-labelledby="fixedCostManagerTitle">
                        <div className="fixed-cost-manager-head">
                            <div>
                                <span className="fixed-cost-eyebrow"><i className="fa-solid fa-shield-heart"></i> PROTECT YOUR ESSENTIALS</span>
                                <h2 id="fixedCostManagerTitle">Monthly essentials</h2>
                                <p>Your recurring costs, all in one place.</p>
                            </div>
                            <button type="button" className="modal-close fixed-cost-manager-close" aria-label="Close monthly essentials" onClick={close}>
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>

                        <div className="fixed-cost-manager-total">
                            <span>Total reserved each month</span>
                            <strong>₹{inr(sumAmounts(fixedCosts))}</strong>
                        </div>

                        <div className="fixed-cost-list fixed-cost-manager-list">
                            {fixedCosts.map((cost) => (
                                <FixedCostRow
                                    key={cost.id}
                                    cost={cost}
                                    monthKey={monthKey}
                                    actions={{ onTogglePaid, onEdit, onDelete: (c) => onDelete(c, close) }}
                                />
                            ))}
                        </div>

                        <button type="button" className="fixed-cost-manager-add" onClick={onAdd}>
                            <i className="fa-solid fa-plus"></i> Add another monthly cost
                        </button>
                    </section>
                );
            }}
        </Modal>
    );
}

/* ---------- add / edit form modal ---------- */

export function FixedCostModal({ existing, onSave, onClose }) {
    const [form, setForm] = useState({
        name: existing?.name || "",
        amount: existing?.amount ? String(existing.amount) : "",
        dueDay: String(existing?.dueDay || 1),
        category: existing?.category || "",
    });
    const [errors, setErrors] = useState({});
    const [menuOpen, setMenuOpen] = useState(false);
    const categoryRef = useRef(null);
    const menuRef = useRef(null);
    const nameRef = useRef(null);

    useEffect(() => {
        nameRef.current?.focus();
    }, []);

    const query = form.category.trim().toLowerCase();
    const options = FIXED_COST_CATEGORIES.filter((c) => !query || c.name.toLowerCase().includes(query));
    const customValue = Boolean(query) && options.length === 0;

    const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

    const chooseCategory = (name) => {
        setForm((f) => ({ ...f, category: name }));
        setMenuOpen(false);
        categoryRef.current?.focus();
    };

    const handleSubmit = (e, close) => {
        e.preventDefault();
        const name = form.name.trim();
        const amount = Number(form.amount);
        const dueDay = Number(form.dueDay);
        const category = form.category.trim();

        const errs = {};
        if (name.length < 2) errs.name = "Add a short name for this cost";
        if (!Number.isFinite(amount) || amount <= 0) errs.amount = "Enter an amount greater than zero";
        if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) errs.dueDay = "Choose a day from 1 to 31";
        if (!category) errs.category = "Choose a type or type your own";
        setErrors(errs);
        if (Object.keys(errs).length) return;

        onSave({
            id: existing?.id || `fixed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name,
            amount,
            dueDay,
            category,
            paidMonth: existing?.paidMonth || "",
        });
        close();
    };

    return (
        <Modal onClose={onClose}>
            {(close) => (
                <div
                    className="modal-box fixed-cost-modal"
                    onClick={(e) => {
                        if (!e.target.closest(".fixed-cost-type-picker")) setMenuOpen(false);
                    }}
                >
                    <div className="modal-head">
                        <h3>{existing ? "Edit monthly essential" : "Add a monthly essential"}</h3>
                        <button type="button" className="modal-close" aria-label="Close" onClick={close}>
                            <i className="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                    <p className="fixed-cost-modal-copy">
                        Reserve rent, hostel fees, or another recurring bill before planning your everyday budget.
                    </p>

                    <form noValidate onSubmit={(e) => handleSubmit(e, close)}>
                        <div className="form-group">
                            <label htmlFor="fixedCostName">What is it?</label>
                            <input ref={nameRef} id="fixedCostName" maxLength={50} placeholder="e.g. PG rent" value={form.name} onChange={set("name")} />
                            <span className="error-text">{errors.name}</span>
                        </div>

                        <div className="fixed-cost-form-row">
                            <div className="form-group">
                                <label htmlFor="fixedCostAmount">Amount (₹)</label>
                                <input id="fixedCostAmount" type="number" min="1" step="1" inputMode="decimal" placeholder="10000" value={form.amount} onChange={set("amount")} />
                                <span className="error-text">{errors.amount}</span>
                            </div>
                            <div className="form-group">
                                <label htmlFor="fixedCostDay">Due day each month</label>
                                <input id="fixedCostDay" type="number" min="1" max="31" step="1" value={form.dueDay} onChange={set("dueDay")} />
                                <span className="error-text">{errors.dueDay}</span>
                            </div>
                        </div>

                        <div className="form-group">
                            <label htmlFor="fixedCostCategory">Type or choose</label>
                            <div className="fixed-cost-type-picker">
                                <input
                                    ref={categoryRef}
                                    id="fixedCostCategory"
                                    maxLength={30}
                                    autoComplete="off"
                                    placeholder="Type a cost type"
                                    aria-controls="fixedCostCategoryMenu"
                                    aria-expanded={menuOpen}
                                    value={form.category}
                                    onChange={(e) => {
                                        set("category")(e);
                                        setMenuOpen(true);
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === "ArrowDown") {
                                            e.preventDefault();
                                            setMenuOpen(true);
                                            requestAnimationFrame(() => menuRef.current?.querySelector("button")?.focus());
                                        } else if (e.key === "Escape") {
                                            setMenuOpen(false);
                                        }
                                    }}
                                />
                                <button
                                    type="button"
                                    className="fixed-cost-type-toggle"
                                    aria-label="Show suggested types"
                                    aria-expanded={menuOpen}
                                    onClick={() => setMenuOpen((o) => !o)}
                                >
                                    <i className="fa-solid fa-chevron-down"></i>
                                </button>
                                <div
                                    ref={menuRef}
                                    className={`fixed-cost-type-menu${customValue ? " has-custom-value" : ""}`}
                                    id="fixedCostCategoryMenu"
                                    role="listbox"
                                    hidden={!menuOpen}
                                >
                                    {options.map((c) => (
                                        <button type="button" role="option" className="fixed-cost-type-option" key={c.name} onClick={() => chooseCategory(c.name)}>
                                            <i className={`fa-solid ${c.icon}`}></i>
                                            <span>{c.name}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <span className="error-text">{errors.category}</span>
                        </div>

                        <div className="fixed-cost-modal-note">
                            <i className="fa-solid fa-circle-info"></i>
                            <span>
                                This amount is reserved automatically every month. Mark it paid when you send it; it
                                won't be added to your daily ledger.
                            </span>
                        </div>

                        <div className="modal-actions">
                            <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
                            <button type="submit" className="btn btn-primary">{existing ? "Save changes" : "Add essential"}</button>
                        </div>
                    </form>
                </div>
            )}
        </Modal>
    );
}
