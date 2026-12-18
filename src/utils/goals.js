/*==========================================
  SAVINGS GOALS + MONTH-END CHECK-IN (pure functions)
==========================================*/

import { getCurrentMonthKey, getMonthExpenses, previousMonthKey, sumAmounts } from "./dashboard.js";

export const GOAL_ICONS = [
    "fa-piggy-bank",
    "fa-mobile-screen",
    "fa-laptop",
    "fa-umbrella-beach",
    "fa-motorcycle",
    "fa-gift",
    "fa-graduation-cap",
    "fa-headphones",
];

export function goalProgress(goal) {
    const target = Number(goal.target) || 0;
    const saved = Number(goal.saved) || 0;
    return {
        pct: target > 0 ? Math.min(100, (saved / target) * 100) : 0,
        left: Math.max(target - saved, 0),
        done: target > 0 && saved >= target,
    };
}

export const totalSaved = (goals) => goals.reduce((s, g) => s + Number(g.saved || 0), 0);

/**
 * What the app expects you to have left at the end of `monthKey`:
 * budget − essentials − everything you logged that month.
 */
export function monthSummary(data, monthKey) {
    const budget = Number(data.budget?.amount || 0);
    const essentials = sumAmounts(data.fixedCosts || []);
    const tracked = sumAmounts(getMonthExpenses(data.expenses, monthKey));
    return { budget, essentials, tracked, expectedLeft: Math.max(budget - essentials - tracked, 0) };
}

/**
 * Compare the expected leftover with the real balance the student types in.
 * untracked = money that left the wallet but was never logged.
 * extra     = more money than expected (a gift, or income not counted).
 */
export function reconcile(expectedLeft, realBalance) {
    const real = Math.max(Number(realBalance) || 0, 0);
    const gap = Math.round((expectedLeft - real) * 100) / 100;
    return { real, untracked: Math.max(gap, 0), extra: Math.max(-gap, 0) };
}

/**
 * Which month should we ask about right now, if any?
 * - Last 3 days of a month: ask about this month.
 * - First 10 days of a month: ask about last month.
 * Returns null if not in a check-in window or already done.
 */
export function checkInDue(checkins, now = new Date()) {
    const day = now.getDate();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const current = getCurrentMonthKey();
    let month = null;
    if (daysInMonth - day < 3) month = current;
    else if (day <= 10) month = previousMonthKey(current);
    if (!month || checkins.some((c) => c.id === month)) return null;
    return month;
}
