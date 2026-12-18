import { useState } from "react";
import BudgetModal from "../components/dashboard/BudgetModal.jsx";
import { FixedCostManager, FixedCostModal } from "../components/dashboard/FixedCosts.jsx";
import { BudgetCard, EssentialsCard, QuickBar, RecentSpends, SpendCalendar, SplitCard, WeekCard } from "../components/dashboard/Bento.jsx";
import AppShell from "../components/AppShell.jsx";
import { CheckInModal, GoalModal, GoalMoneyModal } from "../components/goals/GoalModals.jsx";
import Ledger from "../components/dashboard/Ledger.jsx";
import ExpenseEditModal from "../components/dashboard/ExpenseEditModal.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useDashData } from "../hooks/useDashData.js";
import { usePageStyles, usePageTitle } from "../hooks/usePageStyles.js";
import { useIsPhone } from "../hooks/useIsPhone.js";
import PhoneApp from "../components/phone/PhoneApp.jsx";
import {
    buildExpense,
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
import appCss from "../styles/app-shell.css?inline";

/** Everything committed this month: everyday spending + fixed essentials. */
const committedThisMonth = (data) => sumAmounts(getMonthExpenses(data.expenses)) + sumAmounts(data.fixedCosts);

export default function Dashboard() {
    usePageStyles(dashboardCss, responsiveCss, phoneAppCss, appCss);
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

    const addExpense = (itemRaw, amount, { quiet = false, category = null } = {}) => {
        let expense;
        let before = 0;
        const next = update((d) => {
            before = committedThisMonth(d);
            expense = buildExpense(itemRaw, amount, d.expenses, category);
            return { ...d, expenses: [expense, ...d.expenses] };
        });
        notifyBudgetThreshold(before, before + expense.amount, next.budget?.amount || 0);
        setMonthKey(getCurrentMonthKey());
        if (!quiet) showToast(`Added "${expense.item}" — ₹${inr(expense.amount)}`, "success");
    };

    /** Your share of a split bill also counts as your own spending. */
    const logSplitShare = (title, share) => {
        addExpense(title, share, { quiet: true });
        showToast(`Your share ₹${inr(share)} added to your spends`, "success");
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

    /* ---------- savings goals + month-end ---------- */

    const saveGoal = (goal) => {
        const isEdit = data.goals.some((g) => g.id === goal.id);
        update((d) => ({ ...d, goals: isEdit ? d.goals.map((g) => (g.id === goal.id ? goal : g)) : [...d.goals, goal] }));
        showToast(isEdit ? "Goal updated" : `Goal "${goal.name}" created`, "success");
    };

    const deleteGoal = (goal) => {
        if (!window.confirm(`Delete the goal "${goal.name}"?`)) return;
        update((d) => ({ ...d, goals: d.goals.filter((g) => g.id !== goal.id) }));
        showToast("Goal deleted", "info");
    };

    const moveGoalMoney = (goalId, delta) => {
        let reached = false;
        update((d) => ({
            ...d,
            goals: d.goals.map((g) => {
                if (g.id !== goalId) return g;
                const saved = Math.max(0, Number(g.saved) + delta);
                reached = delta > 0 && g.saved < g.target && saved >= g.target;
                return { ...g, saved };
            }),
        }));
        if (reached) showToast("Goal reached! Well done.", "success");
        else showToast(delta > 0 ? `₹${inr(delta)} added to your goal` : `₹${inr(-delta)} taken out`, "success");
    };

    const saveCheckIn = (checkin, goalId, amount) => {
        update((d) => ({
            ...d,
            checkins: [checkin, ...d.checkins.filter((c) => c.id !== checkin.id)].sort((a, b) => (a.id < b.id ? 1 : -1)),
            goals: goalId ? d.goals.map((g) => (g.id === goalId ? { ...g, saved: Number(g.saved) + amount } : g)) : d.goals,
        }));
        showToast(amount > 0 ? `Month closed. ₹${inr(amount)} moved to savings` : "Month closed", "success");
    };

    /** One tap on a "dream" idea creates the goal. Returns its id. */
    const createDreamGoal = (dream) => {
        const goal = { id: `g${Date.now().toString(36)}`, name: dream.name, target: dream.target, saved: 0, icon: dream.icon, createdAt: new Date().toISOString() };
        update((d) => ({ ...d, goals: [...d.goals, goal] }));
        showToast(`Saving for ${goal.name}. Tap it to add money.`, "success");
        return goal.id;
    };

    // Everything the Savings side of the budget card can do.
    const goalHandlers = {
        onCreateGoal: createDreamGoal,
        onCustomGoal: () => setModal({ type: "goal", goal: null }),
        onEditGoal: (goal) => setModal({ type: "goal", goal }),
        onMoney: moveGoalMoney,
        onWithdraw: (goal) => setModal({ type: "goalMoney", id: goal.id }),
        onCheckIn: (month) => setModal({ type: "checkin", month }),
    };

    const deleteFixedCost = (cost, closeManager) => {
        if (!window.confirm(`Remove ${cost.name} from your monthly essentials?`)) return;
        const next = update((d) => ({ ...d, fixedCosts: d.fixedCosts.filter((c) => c.id !== cost.id) }));
        if (next.fixedCosts.length === 0) closeManager();
        showToast("Monthly essential removed", "success");
    };

    const editingExpense = modal?.type === "expense" ? data.expenses.find((e) => e.id === modal.id) : null;
    const moneyGoal = modal?.type === "goalMoney" ? data.goals.find((g) => g.id === modal.id) : null;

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
            {modal?.type === "goal" && (
                <GoalModal goal={modal.goal} onSave={saveGoal} onDelete={deleteGoal} onClose={closeModal} />
            )}
            {moneyGoal && <GoalMoneyModal goal={moneyGoal} initialMode="take" onSave={moveGoalMoney} onClose={closeModal} />}
            {modal?.type === "checkin" && (
                <CheckInModal data={data} monthKey={modal.month} onSave={saveCheckIn} onClose={closeModal} />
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
                    goalHandlers={goalHandlers}
                    onLogSplitShare={logSplitShare}
                    userId={session?.id}
                />
                {modals}
            </>
        );
    }

    const hour = new Date().getHours();
    const hello = hour < 5 ? "Up late" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    const todaySpent = sumAmounts(data.expenses.filter((e) => new Date(e.date).toDateString() === new Date().toDateString()));
    const dueSoon = data.fixedCosts.filter((c) => c.paidMonth !== getCurrentMonthKey()).length;
    const exportThisMonth = () => exportCsv(getMonthExpenses(data.expenses, getCurrentMonthKey()));
    const summary = data.budget
        ? `You can safely spend ₹${inr(Math.floor(stats.avgPerDayRemaining))} today${todaySpent ? `, and you've spent ₹${inr(todaySpent)} so far` : ""}.${dueSoon ? ` ${dueSoon} essential${dueSoon === 1 ? " is" : "s are"} still due this month.` : ""}`
        : "Set your monthly budget and Dr. Wallet will tell you what's safe to spend each day.";

    return (
        <AppShell>
            <div className="ax-main">
                <div className="ax-center">
                    <QuickBar expenses={data.expenses} onAdd={addExpense} />

                    <header className="ax-hello">
                        <h1>{hello}, {greetingName}</h1>
                        <p>{summary}</p>
                    </header>

                    <div className="bx-grid">
                        <BudgetCard data={data} stats={stats} onEditBudget={(prefill) => setModal({ type: "budget", prefill })} savings={goalHandlers} />
                        <WeekCard expenses={data.expenses} />
                        <EssentialsCard
                            fixedCosts={data.fixedCosts}
                            onAdd={() => setModal({ type: "fixedCost", cost: null })}
                            onManage={() => setModal({ type: "manager" })}
                            onTogglePaid={toggleFixedPaid}
                        />
                        <SplitCard userId={session?.id} />
                    </div>

                    <RecentSpends
                        expenses={data.expenses}
                        onEdit={(id) => setModal({ type: "expense", id })}
                        onDelete={deleteExpense}
                        onAgain={(item, amount) => addExpense(item, amount)}
                    />

                    <section className="ax-ledger" id="spends">
                        <Ledger
                            data={data}
                            monthKey={monthKey}
                            onMonthChange={setMonthKey}
                            onEdit={(id) => setModal({ type: "expense", id })}
                            onDelete={deleteExpense}
                            onExport={exportCsv}
                        />
                    </section>
                </div>

                <SpendCalendar
                    expenses={data.expenses}
                    onAddClick={() => document.getElementById("itemInput")?.focus()}
                    onExport={exportThisMonth}
                />
            </div>

            {modals}
        </AppShell>
    );
}
