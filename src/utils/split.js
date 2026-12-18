/*==========================================
  SPLIT WITH FRIENDS: the maths (pure functions)

  Every bill moves money the same way:
  - the payer gets +amount (they are owed it),
  - each person it was shared by gets −(their share).
  A "settle" is just a bill shared by one person: when Kabir pays
  Aarav back ₹200, Kabir gets +200 and Aarav gets −200.
==========================================*/

const round2 = (n) => Math.round(n * 100) / 100;

/** Split `amount` into `n` shares in paise, so they always add up exactly. */
export function equalShares(amount, n) {
    const paise = Math.round(Number(amount) * 100);
    const base = Math.floor(paise / n);
    const extra = paise - base * n;
    return Array.from({ length: n }, (_, i) => (base + (i < extra ? 1 : 0)) / 100);
}

/** Map of memberId -> balance. Positive = others owe them; negative = they owe. */
export function computeBalances(members, bills) {
    const bal = Object.fromEntries(members.map((m) => [m.id, 0]));
    bills.forEach((b) => {
        const among = (b.split_among || []).filter((id) => id in bal);
        if (!(b.paid_by in bal) || among.length === 0) return;
        bal[b.paid_by] += Number(b.amount);
        equalShares(b.amount, among.length).forEach((share, i) => {
            bal[among[i]] -= share;
        });
    });
    Object.keys(bal).forEach((k) => (bal[k] = round2(bal[k])));
    return bal;
}

/**
 * The fewest payments that settle everyone up:
 * biggest debtor pays biggest creditor, repeat.
 * Returns [{ from, to, amount }] using member ids.
 */
export function simplifyDebts(balances) {
    const debtors = [];
    const creditors = [];
    Object.entries(balances).forEach(([id, v]) => {
        if (v < -0.009) debtors.push({ id, amt: -v });
        else if (v > 0.009) creditors.push({ id, amt: v });
    });
    debtors.sort((a, b) => b.amt - a.amt);
    creditors.sort((a, b) => b.amt - a.amt);

    const out = [];
    let i = 0;
    let j = 0;
    while (i < debtors.length && j < creditors.length) {
        const pay = round2(Math.min(debtors[i].amt, creditors[j].amt));
        if (pay > 0) out.push({ from: debtors[i].id, to: creditors[j].id, amount: pay });
        debtors[i].amt = round2(debtors[i].amt - pay);
        creditors[j].amt = round2(creditors[j].amt - pay);
        if (debtors[i].amt <= 0.009) i += 1;
        if (creditors[j].amt <= 0.009) j += 1;
    }
    return out;
}

/** My share of one bill (0 if I'm not in it). */
export function shareOf(bill, memberId) {
    const among = bill.split_among || [];
    const idx = among.indexOf(memberId);
    if (idx < 0) return 0;
    return equalShares(bill.amount, among.length)[idx];
}

/** Total spent on bills in the group (settle-ups are not spending). */
export const groupTotal = (bills) => round2(bills.filter((b) => b.kind !== "settle").reduce((s, b) => s + Number(b.amount), 0));
