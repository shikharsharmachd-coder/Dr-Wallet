import { describe, expect, it } from "vitest";
import { computeBalances, equalShares, groupTotal, shareOf, simplifyDebts } from "./split.js";
import { goalProgress, reconcile } from "./goals.js";

const members = [{ id: "a" }, { id: "b" }, { id: "c" }];

describe("equalShares", () => {
    it("always adds up to the exact amount", () => {
        const s = equalShares(100, 3);
        expect(s).toEqual([33.34, 33.33, 33.33]);
        expect(s.reduce((x, y) => x + y, 0)).toBeCloseTo(100, 5);
    });
});

describe("computeBalances", () => {
    it("credits the payer and debits each sharer", () => {
        const bal = computeBalances(members, [{ amount: 900, paid_by: "a", split_among: ["a", "b", "c"] }]);
        expect(bal).toEqual({ a: 600, b: -300, c: -300 });
    });

    it("treats a settle-up as a one-person bill", () => {
        const bal = computeBalances(members, [
            { amount: 900, paid_by: "a", split_among: ["a", "b", "c"] },
            { amount: 300, paid_by: "b", split_among: ["a"], kind: "settle" },
        ]);
        expect(bal).toEqual({ a: 300, b: 0, c: -300 });
    });

    it("ignores bills for members that no longer exist", () => {
        const bal = computeBalances(members, [{ amount: 50, paid_by: "zzz", split_among: ["a"] }]);
        expect(bal).toEqual({ a: 0, b: 0, c: 0 });
    });
});

describe("simplifyDebts", () => {
    it("settles everyone with the fewest payments", () => {
        const pays = simplifyDebts({ a: 600, b: -300, c: -300 });
        expect(pays).toEqual([
            { from: "b", to: "a", amount: 300 },
            { from: "c", to: "a", amount: 300 },
        ]);
    });

    it("returns nothing when everyone is even", () => {
        expect(simplifyDebts({ a: 0, b: 0 })).toEqual([]);
    });
});

describe("shareOf / groupTotal", () => {
    it("finds one person's share and leaves settle-ups out of the total", () => {
        const bill = { amount: 100, split_among: ["a", "b", "c"] };
        expect(shareOf(bill, "a")).toBe(33.34);
        expect(shareOf(bill, "z")).toBe(0);
        expect(groupTotal([{ amount: 100 }, { amount: 40, kind: "settle" }])).toBe(100);
    });
});

describe("goals", () => {
    it("caps progress at 100%", () => {
        expect(goalProgress({ target: 1000, saved: 250 })).toEqual({ pct: 25, left: 750, done: false });
        expect(goalProgress({ target: 1000, saved: 1500 }).pct).toBe(100);
    });

    it("finds untracked spending at month end", () => {
        expect(reconcile(2000, 1500)).toEqual({ real: 1500, untracked: 500, extra: 0 });
        expect(reconcile(2000, 2300)).toEqual({ real: 2300, untracked: 0, extra: 300 });
    });
});
