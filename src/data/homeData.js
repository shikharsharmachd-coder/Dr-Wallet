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
        text: "Type \"chai 20\" and hit enter. Dr. Wallet picks the category, and things you buy often become one-tap buttons.",
    },
    {
        icon: "fa-gauge-high",
        title: "Safe to Spend Today",
        text: "One number: how much you can spend today and still last the month. You get a warning at 80% of your budget.",
    },
    {
        icon: "fa-people-arrows",
        title: "Split with Friends",
        text: "Make a group for your room or a trip. Add bills and Dr. Wallet works out who owes whom in the fewest payments.",
    },
    {
        icon: "fa-piggy-bank",
        title: "Savings Goals",
        text: "Save up for a phone or a trip. At month end, type your real balance: leftovers go to a goal and missed spends show up.",
    },
    {
        icon: "fa-house",
        title: "Rent & Mess Set Aside",
        text: "Add monthly fixed costs with due dates. They are kept aside first, and you mark them paid when done.",
    },
    {
        icon: "fa-chart-pie",
        title: "Spending Charts",
        text: "The last 7 days, a category breakdown, and how this month compares with last month.",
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
