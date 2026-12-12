import { useState } from "react";
import Layout from "../components/Layout.jsx";
import BudgetCard from "../components/dashboard/BudgetCard.jsx";
import BudgetModal from "../components/dashboard/BudgetModal.jsx";
import { FixedCostManager, FixedCostModal, FixedCostsCard } from "../components/dashboard/FixedCosts.jsx";
import FlipChartCard from "../components/dashboard/FlipChartCard.jsx";
import QuickAdd from "../components/dashboard/QuickAdd.jsx";
import HotTopics from "../components/dashboard/HotTopics.jsx";
import Ledger from "../components/dashboard/Ledger.jsx";
import ExpenseEditModal from "../components/dashboard/ExpenseEditModal.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useDashData } from "../hooks/useDashData.js";
import { usePageStyles, usePageTitle } from "../hooks/usePageStyles.js";
import { useIsPhone } from "../hooks/useIsPhone.js";
import PhoneApp from "../components/phone/PhoneApp.jsx";
import {
    computeStats,
    detectCategory,
    downloadCsv,
    getCanonicalKey,
    getCurrentMonthKey,
    getMonthExpenses,
    inr,
    sumAmounts,
} from "../utils/dashboard.js";
import dashboardCss from "../styles/dashboard.css?inline";
import responsiveCss from "../styles/responsive.css?inline";
import phoneAppCss from "../styles/phone-app.css?inline";

/** Everything committed this month: everyday spending + fixed essentials. */
const committedThisMonth = (data) => sumAmounts(getMonthExpenses(data.expenses)) + sumAmounts(data.fixedCosts);

export default function Dashboard() {
    usePageStyles(dashboardCss, responsiveCss, phoneAppCss);
    const isPhone = useIsPhone();
    usePageTitle("Dashboard | Dr. Wallet");

    const { session, getDisplayName } = useAuth();
    const { showToast } = useToast();
    const [data, update] = useDashData(session?.id, session?.email, (msg) => showToast(msg, "error"));
    const [monthKey, setMonthKey] = useState(getCurrentMonthKey);

    // Which pop-up is open: null | {type:"budget"} | {type:"fixedCost", cost} | {type:"manager"} | {type:"expense", id}
    const [modal, setModal] = useState(null);
    const closeModal = () => setModal(null);

    const stats = computeStats(data);

    /* ---------- greeting ---------- */

    const displayName = getDisplayName();
    const greetingName = (session?.displayPreference || "name") === "name" ? displayName.split(" ")[0] : displayName;
    const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

    /* ---------- budget alerts ---------- */

    const notifyBudgetThreshold = (before, after, budget) => {
        if (!budget || budget <= 0) return;
        if (before < budget && after >= budget) {
            showToast(
                after > budget
                    ? `You've exceeded your monthly budget by ₹${inr(Math.round(after - budget))}`
                    : "You've reached your monthly budget",
                "warning"
            );
        } else if (before < budget * 0.8 && after >= budget * 0.8) {
            showToast("You've used 80% of your monthly budget", "warning");
        }
    };

    /* ---------- expenses ---------- */

    const addExpense = (itemRaw, amount) => {
        let expense;
        let before = 0;
        const next = update((d) => {
            before = committedThisMonth(d);
            const cat = detectCategory(itemRaw);
            const existingKeys = [...new Set(d.expenses.map((e) => e.canonicalKey).filter(Boolean))];
            expense = {
                id: `e${Date.now()}${Math.random().toString(16).slice(2, 6)}`,
                item: itemRaw.trim(),
                amount: Number(amount),
                category: cat.name,
                icon: cat.icon,
                color: cat.color,
                date: new Date().toISOString(),
                canonicalKey: getCanonicalKey(itemRaw, existingKeys),
            };
            return { ...d, expenses: [expense, ...d.expenses] };
        });
        notifyBudgetThreshold(before, before + expense.amount, next.budget?.amount || 0);
        setMonthKey(getCurrentMonthKey());
        showToast(`Added "${expense.item}" — ₹${expense.amount}`, "success");
    };

    const deleteExpense = (id) => {
        const index = data.expenses.findIndex((e) => e.id === id);
        if (index < 0) return;
        const removed = data.expenses[index];
        update((d) => ({ ...d, expenses: d.expenses.filter((e) => e.id !== id) }));

        showToast(`Removed ${removed.item}`, "info", {
            duration: 6000,
            action: {
                label: "Undo",
                onClick: () => {
                    update((d) => {
                        if (d.expenses.some((e) => e.id === removed.id)) return d;
                        const expenses = [...d.expenses];
                        expenses.splice(Math.min(index, expenses.length), 0, removed);
                        return { ...d, expenses };
                    });
                    showToast("Expense restored", "success");
                },
            },
        });
    };

    const saveExpenseEdit = (id, { item, amount, dateValue }) => {
        let before = 0;
        const next = update((d) => {
            before = committedThisMonth(d);
            const category = detectCategory(item);
            const existingKeys = [...new Set(d.expenses.filter((e) => e.id !== id).map((e) => e.canonicalKey).filter(Boolean))];
            return {
                ...d,
                expenses: d.expenses.map((e) =>
                    e.id === id
                        ? {
                              ...e,
                              item,
                              amount,
                              date: new Date(`${dateValue}T12:00:00`).toISOString(),
                              category: category.name,
                              icon: category.icon,
                              color: category.color,
                              canonicalKey: getCanonicalKey(item, existingKeys),
                          }
                        : e
                ),
            };
        });
        notifyBudgetThreshold(before, committedThisMonth(next), next.budget?.amount || 0);
        showToast("Expense updated", "success");
    };

    const exportCsv = (visibleExpenses) => {
        if (visibleExpenses.length === 0) {
            showToast("There are no matching transactions to export", "info");
            return;
        }
        downloadCsv(visibleExpenses, monthKey);
        showToast(`Exported ${visibleExpenses.length} transaction${visibleExpenses.length === 1 ? "" : "s"}`, "success");
    };

    /* ---------- budget ---------- */

    const saveBudget = (amount) => {
        const next = update((d) => ({ ...d, budget: { amount, setAt: new Date().toISOString() } }));
        const committed = committedThisMonth(next);
        showToast("Budget saved!", "success");
        if (committed > amount) {
            showToast(`You've already exceeded this budget by ₹${inr(Math.round(committed - amount))}`, "warning");
        } else if (committed >= amount * 0.8) {
            showToast("You've already used 80% of this budget", "warning");
        }
    };

    /* ---------- fixed monthly costs ---------- */

    const saveFixedCost = (cost, isEdit) => {
        const next = update((d) => ({
            ...d,
            fixedCosts: isEdit ? d.fixedCosts.map((c) => (c.id === cost.id ? cost : c)) : [...d.fixedCosts, cost],
        }));
        if (next.budget && committedThisMonth(next) > Number(next.budget.amount || 0)) {
            showToast("Essentials and everyday spending are above this month's budget", "warning");
        } else {
            showToast(isEdit ? "Monthly essential updated" : "Monthly essential added and set aside", "success");
        }
    };

    const toggleFixedPaid = (id) => {
        const current = getCurrentMonthKey();
        update((d) => ({
            ...d,
            fixedCosts: d.fixedCosts.map((c) =>
                c.id === id ? { ...c, paidMonth: c.paidMonth === current ? "" : current } : c
            ),
        }));
    };

    const deleteFixedCost = (cost, closeManager) => {
        if (!window.confirm(`Remove ${cost.name} from your monthly essentials?`)) return;
        const next = update((d) => ({ ...d, fixedCosts: d.fixedCosts.filter((c) => c.id !== cost.id) }));
        if (next.fixedCosts.length === 0) closeManager();
        showToast("Monthly essential removed", "success");
    };

    const editingExpense = modal?.type === "expense" ? data.expenses.find((e) => e.id === modal.id) : null;

    // Pop-ups shared by the phone app and the laptop dashboard.
    const modals = (
        <>
            {modal?.type === "budget" && (
                <BudgetModal prefill={modal.prefill} onSave={saveBudget} onClose={closeModal} />
            )}
            {modal?.type === "fixedCost" && (
                <FixedCostModal
                    existing={modal.cost}
                    onSave={(cost) => saveFixedCost(cost, Boolean(modal.cost))}
                    onClose={closeModal}
                />
            )}
            {modal?.type === "manager" && (
                <FixedCostManager
                    fixedCosts={data.fixedCosts}
                    onClose={closeModal}
                    onAdd={() => setModal({ type: "fixedCost", cost: null })}
                    onEdit={(cost) => setModal({ type: "fixedCost", cost })}
                    onTogglePaid={toggleFixedPaid}
                    onDelete={deleteFixedCost}
                />
            )}
            {editingExpense && (
                <ExpenseEditModal
                    expense={editingExpense}
                    onSave={(changes) => saveExpenseEdit(editingExpense.id, changes)}
                    onClose={closeModal}
                    onDelete={isPhone ? deleteExpense : undefined}
                />
            )}
        </>
    );

    if (isPhone) {
        return (
            <>
                <PhoneApp
                    data={data}
                    stats={stats}
                    monthKey={monthKey}
                    onMonthChange={setMonthKey}
                    greetingName={greetingName}
                    onAdd={addExpense}
                    onEditSpend={(id) => setModal({ type: "expense", id })}
                    onEditBudget={(prefill) => setModal({ type: "budget", prefill })}
                    onAddFixed={() => setModal({ type: "fixedCost", cost: null })}
                    onManageFixed={() => setModal({ type: "manager" })}
                    onTogglePaid={toggleFixedPaid}
                    onExport={exportCsv}
                />
                {modals}
            </>
        );
    }

    return (
        <Layout>
            <main className="dash-main">
                {/* ========== HEADER ========== */}
                <div className="dash-section dash-head">
                    <div>
                        <h1>Hey, {greetingName}</h1>
                        <p>Here's where your money went — {today}</p>
                    </div>
                </div>

                {/* ========== BUDGET + FIXED COSTS ========== */}
                <section className="dash-section dash-overview-grid">
                    <div id="budgetContainer">
                        <BudgetCard
                            data={data}
                            stats={stats}
                            onEditBudget={(prefill) => setModal({ type: "budget", prefill })}
                        />
                    </div>
                    <div id="fixedCostsContainer">
                        <FixedCostsCard
                            fixedCosts={data.fixedCosts}
                            onAdd={() => setModal({ type: "fixedCost", cost: null })}
                            onManage={() => setModal({ type: "manager" })}
                        />
                    </div>
                </section>

                {/* ========== 3D FLIP CHART ========== */}
                <section className="dash-section chart-dashboard-grid dash-chart-section">
                    <aside className="student-side-note student-side-note-left" aria-label="A student budget reminder">
                        <span className="side-note-orbit orbit-one"><i className="fa-solid fa-mug-hot"></i></span>
                        <span className="side-note-orbit orbit-two"><i className="fa-solid fa-book-open"></i></span>
                        <div className="side-note-icon"><i className="fa-solid fa-seedling"></i></div>
                        <span className="side-note-kicker">A small reminder</span>
                        <h3>Progress beats perfection.</h3>
                        <p>A few honest entries are more useful than a perfect budget you never open.</p>
                    </aside>

                    <FlipChartCard expenses={data.expenses} monthKey={monthKey} />

                    <aside className="student-side-note student-side-note-right" aria-label="A student budget reminder">
                        <span className="side-note-orbit orbit-three"><i className="fa-solid fa-house"></i></span>
                        <span className="side-note-orbit orbit-four"><i className="fa-solid fa-bus"></i></span>
                        <div className="side-note-icon"><i className="fa-solid fa-heart"></i></div>
                        <span className="side-note-kicker">Keep it balanced</span>
                        <h3>Essentials first. You still get to live.</h3>
                        <p>Your budget is here to help you make choices, not make you feel guilty.</p>
                    </aside>
                </section>

                {/* ========== QUICK ADD ========== */}
                <section className="dash-section dash-quickadd-section">
                    <QuickAdd onAdd={addExpense} />
                    <HotTopics expenses={data.expenses} onAdd={addExpense} />
                </section>

                {/* ========== LEDGER ========== */}
                <section className="dash-section dash-ledger-section">
                    <Ledger
                        data={data}
                        monthKey={monthKey}
                        onMonthChange={setMonthKey}
                        onEdit={(id) => setModal({ type: "expense", id })}
                        onDelete={deleteExpense}
                        onExport={exportCsv}
                    />
                </section>
            </main>

            {modals}
        </Layout>
    );
}
