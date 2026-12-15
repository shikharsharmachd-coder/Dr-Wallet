/*==========================================
  Tests for the app's logic: categories, money maths,
  Hot Topics, filters and fixed-cost due dates.
  Run with:  npm test
==========================================*/
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    computeStats,
    detectCategory,
    filterExpenses,
    fixedCostDueCopy,
    getCanonicalKey,
    getHotItems,
    getMonthExpenses,
    inr,
    previousMonthKey,
    sumAmounts,
    EMPTY_FILTERS,
} from "./dashboard.js";

/* "Today" is fixed at 15 Dec 2026, noon, so the date maths is predictable. */
beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 15, 12, 0, 0));
});
afterEach(() => {
    vi.useRealTimers();
});

const spend = (item, amount, date, extra = {}) => ({
    id: `${item}-${date}`,
    item,
    amount,
    category: detectCategory(item).name,
    date: new Date(date).toISOString(),
    canonicalKey: item.toLowerCase(),
    ...extra,
});

describe("detectCategory: picks a category from what you type", () => {
    it.each([
        ["pasta", "Food & Mess"],
        ["Canteen lunch", "Food & Mess"],
        ["biryani", "Food & Mess"],
        ["chai 20", "Coffee & Tea"],
        ["cold coffee", "Coffee & Tea"],
        ["momos", "Snacks"],
        ["chocolate", "Snacks"],
        ["milkshake", "Drinks"],
        ["bus pass top-up", "Transport"],
        ["uber to station", "Transport"],
        ["Semester textbook", "Books & Stationery"],
        ["hostel rent", "Hostel & Rent"],
        ["movie with friends", "Entertainment"],
        ["t-shirt", "Shopping"],
        ["paracetamol", "Health"],
        ["jio recharge", "Recharge & Bills"],
    ])("%s → %s", (text, category) => {
        expect(detectCategory(text).name).toBe(category);
    });

    it("matches plurals: 'notebooks' is stationery", () => {
        expect(detectCategory("notebooks").name).toBe("Books & Stationery");
    });

    it("guesses while you type: 'pas' is already food", () => {
        expect(detectCategory("pas").name).toBe("Food & Mess");
    });

    it("phrases win over single words: 'water bill' is a bill, not a drink", () => {
        expect(detectCategory("water").name).toBe("Drinks");
        expect(detectCategory("water bill").name).toBe("Recharge & Bills");
    });

    it("matches whole words only, not hidden pieces of other words", () => {
        // "chocolate" contains "ola" (a cab app), "mushroom" contains "room"
        expect(detectCategory("chocolate").name).not.toBe("Transport");
        expect(detectCategory("mushroom").name).toBe("Other");
        expect(detectCategory("current").name).toBe("Other");
    });

    it("falls back to Other for unknown or too-short text", () => {
        expect(detectCategory("random thing").name).toBe("Other");
        expect(detectCategory("a").name).toBe("Other");
        expect(detectCategory("").name).toBe("Other");
    });

    it("returns an icon and colour with the category", () => {
        const cat = detectCategory("pasta");
        expect(cat.icon).toMatch(/^fa-/);
        expect(cat.color).toMatch(/^#/);
    });
});

describe("money maths", () => {
    it("sumAmounts adds amounts and treats missing ones as 0", () => {
        expect(sumAmounts([{ amount: 20 }, { amount: "40" }, {}])).toBe(60);
        expect(sumAmounts([])).toBe(0);
    });

    it("inr formats rupees the Indian way", () => {
        expect(inr(1234567)).toBe("12,34,567");
        expect(inr(null)).toBe("0");
    });

    it("getMonthExpenses keeps only this month's spends", () => {
        const list = [spend("chai", 20, "2026-12-03T10:00"), spend("chai", 20, "2026-11-28T10:00")];
        expect(getMonthExpenses(list)).toHaveLength(1);
        expect(getMonthExpenses(list, "2026-11")).toHaveLength(1);
    });

    it("previousMonthKey handles the year change", () => {
        expect(previousMonthKey("2026-12")).toBe("2026-11");
        expect(previousMonthKey("2027-01")).toBe("2026-12");
    });
});

describe("computeStats: safe to spend today", () => {
    const data = {
        budget: { amount: 12000 },
        fixedCosts: [{ amount: 3000 }, { amount: 1500 }],
        expenses: [
            spend("canteen lunch", 70, "2026-12-15T13:15"),
            spend("auto", 40, "2026-12-10T09:25"),
            spend("shoes", 1000, "2026-12-02T18:00"),
            spend("old month", 9999, "2026-11-20T10:00"), // last month: not counted
        ],
    };

    it("counts this month's spending and the essentials", () => {
        const s = computeStats(data);
        expect(s.totalSpent).toBe(1110);
        expect(s.fixedCosts).toBe(4500);
        expect(s.budget).toBe(12000);
    });

    it("works out what's left: budget − essentials − spent", () => {
        expect(computeStats(data).remaining).toBe(12000 - 4500 - 1110);
    });

    it("counts today as a day left (15 Dec → 17 days)", () => {
        expect(computeStats(data).daysLeft).toBe(17);
    });

    it("divides what's left by the days left", () => {
        expect(computeStats(data).avgPerDayRemaining).toBeCloseTo(6390 / 17);
    });

    it("never shows a negative 'safe to spend' when over budget", () => {
        const over = { ...data, budget: { amount: 5000 } };
        expect(computeStats(over).remaining).toBeLessThan(0);
        expect(computeStats(over).avgPerDayRemaining).toBe(0);
    });

    it("handles no budget yet", () => {
        const s = computeStats({ budget: null, expenses: [], fixedCosts: [] });
        expect(s.budget).toBe(0);
        expect(s.avgPerDayRemaining).toBe(0);
    });
});

describe("Hot Topics: things you buy again and again", () => {
    it("groups slightly different spellings: 'coff' joins 'coffee'", () => {
        expect(getCanonicalKey("coff", ["coffee"])).toBe("coffee");
        expect(getCanonicalKey("Coffee", ["coffee"])).toBe("coffee");
        expect(getCanonicalKey("pizza", ["coffee"])).toBe("pizza");
    });

    it("shows an item only after 3 or more buys, most frequent first", () => {
        const list = [
            spend("coffee", 110, "2026-12-15T09:00"),
            spend("coffee", 100, "2026-12-14T09:00"),
            spend("coffee", 100, "2026-12-13T09:00"),
            spend("coffee", 100, "2026-12-12T09:00"),
            spend("samosa", 15, "2026-12-15T16:00"),
            spend("samosa", 15, "2026-12-14T16:00"),
            spend("samosa", 15, "2026-12-13T16:00"),
            spend("pizza", 320, "2026-12-15T20:00"),
            spend("pizza", 320, "2026-12-10T20:00"),
        ];
        const hot = getHotItems(list);
        expect(hot.map((h) => h.canonicalKey)).toEqual(["coffee", "samosa"]);
        expect(hot[0].count).toBe(4);
        expect(hot[0].lastAmount).toBe(110); // the newest price
    });
});

describe("filterExpenses: ledger search and filters", () => {
    const list = [
        spend("chai", 20, "2026-12-15T09:00"),
        spend("shoes", 999, "2026-12-05T18:00"),
        spend("canteen lunch", 70, "2026-12-10T13:00"),
    ];

    it("with no filters, shows everything newest first", () => {
        expect(filterExpenses(list, EMPTY_FILTERS).map((e) => e.item)).toEqual(["chai", "canteen lunch", "shoes"]);
    });

    it("searches by item or category name", () => {
        expect(filterExpenses(list, { ...EMPTY_FILTERS, search: "SHOE" })).toHaveLength(1);
        expect(filterExpenses(list, { ...EMPTY_FILTERS, search: "food" })[0].item).toBe("canteen lunch");
    });

    it("filters by amount range and sorts by highest", () => {
        const r = filterExpenses(list, { ...EMPTY_FILTERS, min: "50", sort: "highest" });
        expect(r.map((e) => e.item)).toEqual(["shoes", "canteen lunch"]);
    });

    it("filters by date range", () => {
        const r = filterExpenses(list, { ...EMPTY_FILTERS, from: "2026-12-06", to: "2026-12-14" });
        expect(r.map((e) => e.item)).toEqual(["canteen lunch"]);
    });
});

describe("fixedCostDueCopy: rent and mess due dates", () => {
    it.each([
        [20, "Due in 5 days"],
        [16, "Due in 1 day"],
        [15, "Due today"],
        [10, "Due 5 days ago"],
    ])("due on the %i → %s", (dueDay, text) => {
        expect(fixedCostDueCopy({ dueDay, paidMonth: "" }, "2026-12")).toBe(text);
    });

    it("says paid once marked paid this month", () => {
        expect(fixedCostDueCopy({ dueDay: 5, paidMonth: "2026-12" }, "2026-12")).toBe("Paid this month");
    });

    it("uses the last day for short months (31st in February → 28th)", () => {
        expect(fixedCostDueCopy({ dueDay: 31, paidMonth: "" }, "2027-02")).toBe("Due on the 28th");
    });
});
