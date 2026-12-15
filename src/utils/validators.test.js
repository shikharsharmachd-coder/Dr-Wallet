/*==========================================
  Tests for the form checks used on sign up, contact and profile.
  Run with:  npm test
==========================================*/
import { describe, expect, it } from "vitest";
import { EMAIL_RE, NAME_RE, PHONE_RE, PINCODE_RE, USERNAME_RE } from "./validators.js";

describe("form validation", () => {
    it("email", () => {
        expect(EMAIL_RE.test("student@college.edu")).toBe(true);
        expect(EMAIL_RE.test("no-at-sign.com")).toBe(false);
        expect(EMAIL_RE.test("a b@x.com")).toBe(false);
    });

    it("Indian mobile number: 10 digits starting 6–9", () => {
        expect(PHONE_RE.test("9876543210")).toBe(true);
        expect(PHONE_RE.test("5876543210")).toBe(false);
        expect(PHONE_RE.test("98765")).toBe(false);
    });

    it("PIN code: 6 digits, not starting with 0", () => {
        expect(PINCODE_RE.test("160017")).toBe(true);
        expect(PINCODE_RE.test("060017")).toBe(false);
    });

    it("username: 3–30 letters, numbers or _", () => {
        expect(USERNAME_RE.test("chai_lover_21")).toBe(true);
        expect(USERNAME_RE.test("ab")).toBe(false);
        expect(USERNAME_RE.test("has space")).toBe(false);
    });

    it("name: letters, spaces, dots, apostrophes and hyphens", () => {
        expect(NAME_RE.test("A. D'Souza-Rao")).toBe(true);
        expect(NAME_RE.test("R2D2")).toBe(false);
    });
});
