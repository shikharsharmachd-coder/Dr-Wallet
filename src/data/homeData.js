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
        text: "Type \"chai 20\" and hit enter. Dr. Wallet picks the category from what you typed.",
    },
    {
        icon: "fa-bullseye",
        title: "Monthly Budget",
        text: "Set how much you have for the month. The progress bar shows how much is gone and how much is left.",
    },
    {
        icon: "fa-chart-pie",
        title: "Spending Charts",
        text: "A weekly graph and a category pie chart, plus how this month compares with last month.",
    },
    {
        icon: "fa-triangle-exclamation",
        title: "Overspend Alerts",
        text: "You get a warning when you cross 80% of your budget, while there is still time to slow down.",
    },
    {
        icon: "fa-fire",
        title: "Hot Topics",
        text: "Buy the same thing three times and it becomes a one-tap button. Your daily chai takes one tap.",
    },
    {
        icon: "fa-house",
        title: "Rent & Mess Set Aside",
        text: "Add monthly fixed costs with due dates. They are kept aside first, and you mark them paid when done.",
    },
];

export const trackerPoints = [
    "Categories picked from what you type: food, transit, books, hostel and more",
    "Colour-coded, so big spends stand out",
    "Every entry counts against your monthly budget straight away",
];

export const ledgerRows = [
    { icon: "fa-utensils", iconClass: "icon-food", title: "Canteen lunch", meta: "Food & Mess · 1:20 PM", amount: "− ₹120" },
    { icon: "fa-bus", iconClass: "icon-transit", title: "Bus pass top-up", meta: "Transit · 9:05 AM", amount: "− ₹300" },
    { icon: "fa-book", iconClass: "icon-books", title: "Semester textbook", meta: "Books · Yesterday", amount: "− ₹850" },
    { icon: "fa-wallet", iconClass: "icon-hostel", title: "Monthly allowance", meta: "Income · Yesterday", amount: "+ ₹5,000", income: true },
];
