/*==========================================
  DASHBOARD LOGIC (pure functions, no DOM)
  Ported from the original js/dashboard.js.
==========================================*/

import { CATEGORY_MAP, DEFAULT_CATEGORY } from "../data/categories.js";

/* ---------- formatting ---------- */

export const inr = (n) => Number(n || 0).toLocaleString("en-IN");

export function getCurrentMonthKey() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function formatDateInput(isoDate) {
    const date = new Date(isoDate);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export const isoDateOnly = (d) => formatDateInput(d);

export function formatMonthLabel(monthKey) {
    const [year, month] = monthKey.split("-").map(Number);
    return new Date(year, month - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export function formatLedgerDate(iso) {
    const d = new Date(iso);
    if (d.toDateString() === new Date().toDateString()) {
        return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    }
    return d.toLocaleDateString("en-US", { day: "numeric", month: "short" });
}

export function ordinalSuffix(day) {
    if (day > 10 && day < 14) return "th";
    return ["th", "st", "nd", "rd"][day % 10] || "th";
}

/* ---------- categories ---------- */

const CATEGORY_STYLE = Object.fromEntries(
    [...CATEGORY_MAP, DEFAULT_CATEGORY].map((c) => [c.name, { icon: c.icon, color: c.color }])
);

export function styleForCategory(name) {
    return CATEGORY_STYLE[name] || DEFAULT_CATEGORY;
}

/** Does a typed word match a keyword? Exact, plural, or a long keyword inside a joined word. */
function wordMatches(word, kw) {
    if (word === kw || word === `${kw}s` || word === `${kw}es`) return true;
    return kw.length >= 6 && word.includes(kw); // "vegburger", "chickensandwich"
}

const firstCategory = (test) => CATEGORY_MAP.find((cat) => cat.keywords.some(test));

export function detectCategory(text) {
    const lower = text.toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
    if (lower.length < 2) return DEFAULT_CATEGORY;
    const padded = ` ${lower} `;
    const words = lower.split(" ");
    const last = words[words.length - 1];

    return (
        // 1. Phrases first ("water bill", "cold coffee"), as whole words.
        firstCategory((kw) => kw.includes(" ") && padded.includes(` ${kw} `)) ||
        // 2. Then whole single words.
        firstCategory((kw) => !kw.includes(" ") && words.some((w) => wordMatches(w, kw))) ||
        // 3. Last, a word still being typed: "pas" -> "pasta" (3+ letters).
        (last.length >= 3 && firstCategory((kw) => kw.startsWith(last))) ||
        DEFAULT_CATEGORY
    );
}

/** Groups near-identical item names (e.g. "coff" and "coffee") for Hot Topics. */
export function getCanonicalKey(text, existingKeys) {
    const lower = text.toLowerCase().trim();
    if (lower.length < 2) return lower;
    const match = existingKeys.find(
        (k) => k.length >= 3 && lower.length >= 3 && (k.includes(lower) || lower.includes(k))
    );
    return match || lower;
}

/** A new expense object, with category and Hot Topics key worked out. */
export function buildExpense(itemRaw, amount, existingExpenses = [], categoryOverride = null) {
    const cat = categoryOverride || detectCategory(itemRaw);
    const existingKeys = [...new Set(existingExpenses.map((e) => e.canonicalKey).filter(Boolean))];
    return {
        id: `e${Date.now()}${Math.random().toString(16).slice(2, 6)}`,
        item: itemRaw.trim(),
        amount: Number(amount),
        category: cat.name,
        icon: cat.icon,
        color: cat.color,
        date: new Date().toISOString(),
        canonicalKey: getCanonicalKey(itemRaw, existingKeys),
    };
}

/* ---------- computed values ---------- */

export const sumAmounts = (list) => list.reduce((s, x) => s + Number(x.amount || 0), 0);

export function getMonthExpenses(expenses, monthKey = getCurrentMonthKey()) {
    return expenses.filter((e) => formatDateInput(e.date).slice(0, 7) === monthKey);
}

export function computeStats(data) {
    const monthExpenses = getMonthExpenses(data.expenses);
    const totalSpent = sumAmounts(monthExpenses);
    const budget = data.budget ? data.budget.amount : 0;
    const fixedCosts = sumAmounts(data.fixedCosts || []);
    const remaining = budget - fixedCosts - totalSpent;

    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysLeft = daysInMonth - now.getDate() + 1;
    const avgPerDayRemaining = daysLeft > 0 ? Math.max(remaining, 0) / daysLeft : 0;

    return { totalSpent, budget, fixedCosts, remaining, daysLeft, avgPerDayRemaining };
}

export function computeWeeklySeries(expenses) {
    const today = new Date();
    const todayKey = isoDateOnly(today);
    return Array.from({ length: 7 }, (_, idx) => {
        const d = new Date(today);
        d.setDate(d.getDate() - (6 - idx));
        const key = isoDateOnly(d);
        const total = sumAmounts(expenses.filter((e) => formatDateInput(e.date) === key));
        return { label: key === todayKey ? "Today" : d.toLocaleDateString("en-US", { weekday: "short" }), total };
    });
}

export function computeCategoryBreakdown(expenses, monthKey) {
    const map = {};
    getMonthExpenses(expenses, monthKey).forEach((e) => {
        map[e.category] = (map[e.category] || 0) + e.amount;
    });

    let arr = Object.entries(map)
        .map(([name, total]) => ({ name, total }))
        .sort((a, b) => b.total - a.total);

    if (arr.length > 6) {
        const top = arr.slice(0, 5);
        top.push({ name: "Other", total: arr.slice(5).reduce((s, c) => s + c.total, 0) });
        arr = top;
    }

    const totalAll = arr.reduce((s, c) => s + c.total, 0);
    return arr.map((c) => ({
        ...c,
        pct: totalAll ? (c.total / totalAll) * 100 : 0,
        color: styleForCategory(c.name).color,
    }));
}

export function getHotItems(expenses) {
    const groups = {};
    expenses.forEach((e) => {
        (groups[e.canonicalKey] = groups[e.canonicalKey] || []).push(e);
    });

    return Object.values(groups)
        .filter((g) => g.length >= 3)
        .map((g) => {
            const latest = g[0]; // expenses are stored newest-first
            const style = styleForCategory(latest.category);
            return {
                canonicalKey: latest.canonicalKey,
                item: latest.item,
                icon: latest.icon || style.icon,
                color: latest.color || style.color,
                lastAmount: latest.amount,
                count: g.length,
            };
        })
        .sort((a, b) => b.count - a.count);
}

export function previousMonthKey(monthKey) {
    const [year, month] = monthKey.split("-").map(Number);
    const d = new Date(year, month - 2, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** Month-over-month comparison shown under the report. */
export function computeInsight(allExpenses, monthKey) {
    const prevKey = previousMonthKey(monthKey);
    const currentExpenses = getMonthExpenses(allExpenses, monthKey);
    const previousExpenses = getMonthExpenses(allExpenses, prevKey);
    const currentTotal = sumAmounts(currentExpenses);
    const previousTotal = sumAmounts(previousExpenses);

    if (currentTotal === 0 && previousTotal === 0) {
        return {
            trend: "steady",
            headline: "Your spending insights will appear here",
            detail: "Log expenses for this month to start building a spending comparison.",
        };
    }
    if (previousTotal === 0) {
        return {
            trend: "up",
            headline: `You’ve spent ₹${inr(currentTotal)} this month`,
            detail: `There’s no spending history for ${formatMonthLabel(prevKey)} to compare yet.`,
        };
    }
    if (currentTotal === 0) {
        return {
            trend: "down",
            headline: `No spending recorded for ${formatMonthLabel(monthKey)} yet`,
            detail: `You spent ₹${inr(previousTotal)} in ${formatMonthLabel(prevKey)}.`,
        };
    }

    const difference = currentTotal - previousTotal;
    const percent = Math.round(Math.abs(difference / previousTotal) * 100);
    let result;
    if (difference > 0) {
        result = {
            trend: "up",
            headline: `Spending is up ${percent}% from last month`,
            detail: `That’s ₹${inr(difference)} more than ${formatMonthLabel(prevKey)}.`,
        };
    } else if (difference < 0) {
        result = {
            trend: "down",
            headline: `Spending is down ${percent}% from last month`,
            detail: `You’ve spent ₹${inr(Math.abs(difference))} less than ${formatMonthLabel(prevKey)}.`,
        };
    } else {
        result = {
            trend: "steady",
            headline: "Your spending matches last month",
            detail: `You’ve spent ₹${inr(currentTotal)} in both months.`,
        };
    }

    const byCategory = (list) =>
        list.reduce((totals, e) => {
            totals[e.category] = (totals[e.category] || 0) + Number(e.amount || 0);
            return totals;
        }, {});
    const thisCats = byCategory(currentExpenses);
    const lastCats = byCategory(previousExpenses);
    const biggest = Object.entries(thisCats)
        .map(([category, amount]) => ({ category, difference: amount - (lastCats[category] || 0) }))
        .filter((x) => x.difference > 0)
        .sort((a, b) => b.difference - a.difference)[0];
    if (biggest) {
        result.detail += ` ${biggest.category} is your biggest increase (+₹${inr(biggest.difference)}).`;
    }
    return result;
}

/* ---------- ledger filters ---------- */

export const EMPTY_FILTERS = {
    search: "",
    category: "all",
    sort: "newest",
    from: "",
    to: "",
    min: "",
    max: "",
};

export function filtersAreActive(f) {
    return Boolean(f.search.trim() || f.category !== "all" || f.from || f.to || f.min || f.max);
}

const SORTERS = {
    newest: (a, b) => new Date(b.date) - new Date(a.date),
    oldest: (a, b) => new Date(a.date) - new Date(b.date),
    highest: (a, b) => Number(b.amount) - Number(a.amount),
    lowest: (a, b) => Number(a.amount) - Number(b.amount),
};

export function filterExpenses(expenses, f) {
    const query = f.search.trim().toLowerCase();
    const min = f.min === "" ? null : Number(f.min);
    const max = f.max === "" ? null : Number(f.max);

    return expenses
        .filter((e) => {
            const date = formatDateInput(e.date);
            const amount = Number(e.amount || 0);
            return (
                (!query || `${e.item} ${e.category}`.toLowerCase().includes(query)) &&
                (f.category === "all" || e.category === f.category) &&
                (!f.from || date >= f.from) &&
                (!f.to || date <= f.to) &&
                (min === null || amount >= min) &&
                (max === null || amount <= max)
            );
        })
        .sort(SORTERS[f.sort] || SORTERS.newest);
}

/* ---------- fixed costs ---------- */

export function fixedCostDueCopy(cost, monthKey) {
    if (cost.paidMonth === monthKey) return "Paid this month";
    const [year, month] = monthKey.split("-").map(Number);
    const lastDay = new Date(year, month, 0).getDate();
    const dueDay = Math.min(Number(cost.dueDay) || 1, lastDay);
    if (monthKey !== getCurrentMonthKey()) return `Due on the ${dueDay}${ordinalSuffix(dueDay)}`;
    const today = new Date().getDate();
    if (today === dueDay) return "Due today";
    if (today > dueDay) return `Due ${today - dueDay} day${today - dueDay === 1 ? "" : "s"} ago`;
    return `Due in ${dueDay - today} day${dueDay - today === 1 ? "" : "s"}`;
}

/* ---------- CSV export ---------- */

const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

export function downloadCsv(expenses, monthKey) {
    const rows = [
        ["Date", "Item", "Category", "Amount (INR)"],
        ...expenses.map((e) => [formatDateInput(e.date), e.item, e.category, Number(e.amount || 0)]),
    ];
    const csv = `﻿${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `dr-wallet-transactions-${monthKey}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
