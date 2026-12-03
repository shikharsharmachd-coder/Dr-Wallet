/*==========================================
  HOME PAGE CONTENT
  Every repeated visual on the home page (icons, chips,
  chart bars, cards, ledger rows) comes from these arrays
  and is rendered with .map() instead of copy-pasted HTML.
==========================================*/

export const heroTags = [
    { icon: "fa-utensils", label: "Mess & Canteen" },
    { icon: "fa-house", label: "Hostel Rent" },
    { icon: "fa-bus", label: "Transit" },
    { icon: "fa-book", label: "Books" },
    { icon: "fa-champagne-glasses", label: "Fest Fund" },
];

export const walletCategories = [
    { icon: "fa-utensils", label: "Food & Mess", amount: "₹2,150" },
    { icon: "fa-bus", label: "Transit", amount: "₹640" },
    { icon: "fa-book", label: "Books", amount: "₹1,850" },
];

/** Bar heights for the "Last 7 days" mini chart. */
export const miniChartBars = [40, 65, 30, 80, 55, 70, 90];

export const donutLegend = [
    { className: "dot-hostel", label: "Hostel — 38%" },
    { className: "dot-food", label: "Food — 20%" },
    { className: "dot-transit", label: "Transit — 22%" },
    { className: "dot-other", label: "Other — 20%" },
];

export const features = [
    {
        icon: "fa-bolt",
        title: "Log a Spend in Seconds",
        text: "Add an expense with an amount, a category and a note — no forms, no friction, built for between-class moments.",
    },
    {
        icon: "fa-bullseye",
        title: "Monthly Budget Goals",
        text: "Set a limit per category — mess, transit, fun money — and watch the progress bar so you know before you overspend, not after.",
    },
    {
        icon: "fa-chart-pie",
        title: "Visual Spending Reports",
        text: "A weekly breakdown that shows exactly where your allowance disappeared, without digging through a bank statement.",
    },
    {
        icon: "fa-triangle-exclamation",
        title: "Overspend Alerts",
        text: "Get nudged the moment a category creeps past 80% of budget, so the last week of the month stops being a surprise.",
    },
    {
        icon: "fa-fire",
        title: "Logging Streaks",
        text: "A small daily habit — logging streaks keep you honest about tracking, the same way they keep you honest about spending.",
    },
    {
        icon: "fa-piggy-bank",
        title: "Savings Goals",
        text: "Set aside money for a trip, a gadget or an emergency fund, and track it right alongside your everyday spending.",
    },
];

export const trackerPoints = [
    "Categorised automatically as food, transit, books, hostel & more",
    "Color-coded so overspending is obvious at a glance",
    "Synced to your monthly budget in real time",
];

export const ledgerRows = [
    { icon: "fa-utensils", iconClass: "icon-food", title: "Canteen lunch", meta: "Food & Mess · 1:20 PM", amount: "− ₹120" },
    { icon: "fa-bus", iconClass: "icon-transit", title: "Bus pass top-up", meta: "Transit · 9:05 AM", amount: "− ₹300" },
    { icon: "fa-book", iconClass: "icon-books", title: "Semester textbook", meta: "Books · Yesterday", amount: "− ₹850" },
    { icon: "fa-wallet", iconClass: "icon-hostel", title: "Monthly allowance", meta: "Income · Yesterday", amount: "+ ₹5,000", income: true },
];
