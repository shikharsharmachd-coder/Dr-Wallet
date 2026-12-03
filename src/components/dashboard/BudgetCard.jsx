import { inr } from "../../utils/dashboard.js";

export default function BudgetCard({ data, stats, onEditBudget }) {
    if (!data.budget) {
        return (
            <div className="budget-empty">
                <div>
                    <h3>Set your budget to get started</h3>
                    <p>Tell us how much you've got for this month and we'll help you stay on track.</p>
                </div>
                <button type="button" className="btn" onClick={() => onEditBudget()}>
                    <i className="fa-solid fa-piggy-bank"></i> Set Budget
                </button>
            </div>
        );
    }

    const pct = stats.budget > 0 ? Math.min(100, ((stats.totalSpent + stats.fixedCosts) / stats.budget) * 100) : 0;
    const fillClass = pct >= 100 ? "over" : pct >= 80 ? "warn" : "";

    const boxes = [
        { label: "Monthly money", value: stats.budget, className: "" },
        { label: "Everyday spent", value: stats.totalSpent, className: "danger" },
        { label: "Essentials set aside", value: stats.fixedCosts, className: "fixed-stat" },
        { label: "For everyday use", value: stats.remaining, className: `accent ${stats.remaining < 0 ? "overcommitted" : ""}` },
    ];

    return (
        <div className="budget-card">
            <div className="budget-top">
                <div>
                    <h3>Monthly Budget</h3>
                    <span>{new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}</span>
                </div>
                <button type="button" className="budget-edit-btn" onClick={() => onEditBudget(stats.budget)}>
                    <i className="fa-solid fa-pen"></i> Edit Budget
                </button>
            </div>

            <div className="budget-progress-track">
                <div className={`budget-progress-fill ${fillClass}`} style={{ width: `${pct}%` }}></div>
            </div>
            <p className="budget-allocation-note">
                {stats.fixedCosts
                    ? `₹${inr(stats.fixedCosts)} set aside for essentials`
                    : "Add rent or other essentials below to set them aside"}{" "}
                · ₹{inr(Math.round(stats.avgPerDayRemaining))} a day available for the rest of this month
            </p>

            <div className="stat-grid">
                {boxes.map((box) => (
                    <div className={`stat-box ${box.className}`.trim()} key={box.label}>
                        <span>{box.label}</span>
                        <b>₹{inr(box.value)}</b>
                    </div>
                ))}
            </div>
        </div>
    );
}
