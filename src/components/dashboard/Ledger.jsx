import { useState } from "react";
import { ALL_CATEGORY_NAMES } from "../../data/categories.js";
import {
    EMPTY_FILTERS,
    computeInsight,
    filterExpenses,
    filtersAreActive,
    formatLedgerDate,
    formatMonthLabel,
    getCurrentMonthKey,
    getMonthExpenses,
    inr,
    styleForCategory,
    sumAmounts,
} from "../../utils/dashboard.js";

const SORT_OPTIONS = [
    { value: "newest", label: "Newest first" },
    { value: "oldest", label: "Oldest first" },
    { value: "highest", label: "Highest amount" },
    { value: "lowest", label: "Lowest amount" },
];

const TREND_ICON = { up: "fa-arrow-trend-up", down: "fa-arrow-trend-down", steady: "fa-lightbulb" };

function MonthlyReport({ data, monthKey }) {
    const expenses = getMonthExpenses(data.expenses, monthKey);
    const total = sumAmounts(expenses);
    const average = expenses.length ? Math.round(total / expenses.length) : 0;
    const currentBudget = monthKey === getCurrentMonthKey() && data.budget ? data.budget.amount : null;

    const stats = [
        { label: `Total spent · ${formatMonthLabel(monthKey)}`, value: `₹${inr(total)}` },
        { label: "Transactions", value: expenses.length },
        { label: "Average per transaction", value: `₹${inr(average)}` },
    ];
    if (currentBudget) stats.push({ label: "Monthly budget", value: `₹${inr(currentBudget)}` });

    const insight = computeInsight(data.expenses, monthKey);

    return (
        <>
            <div className="monthly-report">
                {stats.map((s) => (
                    <div className="monthly-report-stat" key={s.label}>
                        <span>{s.label}</span>
                        <strong>{s.value}</strong>
                    </div>
                ))}
            </div>
            <div className={`monthly-insight trend-${insight.trend}`} aria-live="polite">
                <i className={`fa-solid ${TREND_ICON[insight.trend]}`} aria-hidden="true"></i>
                <div>
                    <strong>{insight.headline}</strong>
                    <span>{insight.detail}</span>
                </div>
            </div>
        </>
    );
}

export default function Ledger({ data, monthKey, onMonthChange, onEdit, onDelete, onExport }) {
    const [filters, setFilters] = useState(EMPTY_FILTERS);
    const [moreOpen, setMoreOpen] = useState(false);

    const setFilter = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));

    const monthExpenses = getMonthExpenses(data.expenses, monthKey);
    const visible = filterExpenses(monthExpenses, filters);
    const active = filtersAreActive(filters);

    const clearFilters = () => {
        setFilters(EMPTY_FILTERS);
        setMoreOpen(false);
    };

    let list;
    if (monthExpenses.length === 0) {
        list = (
            <div className="ledger-empty">
                <i className="fa-solid fa-receipt"></i>
                No expenses recorded for {formatMonthLabel(monthKey)}.
            </div>
        );
    } else if (visible.length === 0) {
        list = (
            <div className="ledger-empty">
                <i className="fa-solid fa-filter-circle-xmark"></i>
                No transactions match these filters.
            </div>
        );
    } else {
        list = visible.map((e) => {
            const st = styleForCategory(e.category);
            const icon = e.icon || st.icon;
            const color = e.color || st.color;
            return (
                <div className="ledger-item-row" key={e.id}>
                    <div className="ledger-item-icon" style={{ color, background: `${color}1E` }}>
                        <i className={`fa-solid ${icon}`}></i>
                    </div>
                    <div className="ledger-item-info">
                        <b>{e.item}</b>
                        <div className="ledger-item-meta">
                            <span className="cat-pill">{e.category}</span>
                            <span>{formatLedgerDate(e.date)}</span>
                        </div>
                    </div>
                    <div className="ledger-item-amount">− ₹{inr(e.amount)}</div>
                    <div className="ledger-row-actions">
                        <button type="button" className="ledger-edit-btn" aria-label={`Edit ${e.item}`} onClick={() => onEdit(e.id)}>
                            <i className="fa-solid fa-pen"></i>
                        </button>
                        <button type="button" className="ledger-delete-btn" aria-label={`Delete ${e.item}`} onClick={() => onDelete(e.id)}>
                            <i className="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </div>
            );
        });
    }

    return (
        <div className="ledger-card-lg">
            <div className="ledger-card-lg-head">
                <div className="ledger-title-group">
                    <h3>{formatMonthLabel(monthKey)} Transactions</h3>
                    <span>
                        {active
                            ? `${visible.length} of ${monthExpenses.length} entries`
                            : `${monthExpenses.length} ${monthExpenses.length === 1 ? "entry" : "entries"}`}
                    </span>
                </div>
                <div className="ledger-toolbar-actions">
                    <label htmlFor="reportMonth">Report month</label>
                    <input
                        type="month"
                        id="reportMonth"
                        value={monthKey}
                        onChange={(e) => onMonthChange(e.target.value || getCurrentMonthKey())}
                    />
                    <button type="button" className="btn btn-ghost export-csv-btn" onClick={() => onExport(visible)}>
                        <i className="fa-solid fa-file-csv"></i> Export CSV
                    </button>
                </div>
            </div>

            <MonthlyReport data={data} monthKey={monthKey} />

            <div className="ledger-filters" aria-label="Filter transactions">
                <input type="search" placeholder="Search item or category" aria-label="Search transactions" value={filters.search} onChange={setFilter("search")} />
                <select aria-label="Filter by category" value={filters.category} onChange={setFilter("category")}>
                    <option value="all">All categories</option>
                    {ALL_CATEGORY_NAMES.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
                <select aria-label="Sort transactions" value={filters.sort} onChange={setFilter("sort")}>
                    {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <details className="ledger-advanced-filters" open={moreOpen} onToggle={(e) => setMoreOpen(e.currentTarget.open)}>
                    <summary><i className="fa-solid fa-sliders"></i> More filters</summary>
                    <div className="ledger-advanced-grid">
                        <label className="filter-date">From <input type="date" aria-label="Start date" value={filters.from} onChange={setFilter("from")} /></label>
                        <label className="filter-date">To <input type="date" aria-label="End date" value={filters.to} onChange={setFilter("to")} /></label>
                        <label className="filter-amount">Min ₹ <input type="number" min="0" step="1" placeholder="0" aria-label="Minimum amount" value={filters.min} onChange={setFilter("min")} /></label>
                        <label className="filter-amount">Max ₹ <input type="number" min="0" step="1" placeholder="Any" aria-label="Maximum amount" value={filters.max} onChange={setFilter("max")} /></label>
                        <button type="button" className="btn btn-ghost clear-filters-btn" onClick={clearFilters}>Clear filters</button>
                    </div>
                </details>
            </div>

            <div>{list}</div>
        </div>
    );
}
