/* Smart category detection: keywords → category, icon and colour. */
export const CATEGORY_MAP = [
    { name: "Food & Mess", icon: "fa-utensils", color: "#E6B85C", keywords: ["food", "mess", "meal", "lunch", "dinner", "breakfast", "thali", "dhaba", "canteen", "tiffin"] },
    { name: "Coffee & Tea", icon: "fa-mug-hot", color: "#D89B72", keywords: ["coffee", "chai", "tea", "latte", "cappuccino"] },
    { name: "Snacks", icon: "fa-burger", color: "#F08A5D", keywords: ["snack", "chips", "maggi", "samosa", "momo", "momos", "burger", "pizza", "fries", "sandwich", "icecream"] },
    { name: "Drinks", icon: "fa-bottle-water", color: "#63B7A4", keywords: ["juice", "cold drink", "coke", "pepsi", "soda", "drink", "shake"] },
    { name: "Transport", icon: "fa-bus", color: "#f0ed6b", keywords: ["bus", "auto", "cab", "uber", "ola", "metro", "train", "fuel", "petrol", "rickshaw", "rapido"] },
    { name: "Books & Stationery", icon: "fa-book", color: "#B79AD6", keywords: ["book", "notebook", "pen", "pencil", "stationery", "xerox", "print", "photocopy", "assignment"] },
    { name: "Hostel & Rent", icon: "fa-house", color: "#75C49A", keywords: ["rent", "hostel", "room", "pg", "maintenance"] },
    { name: "Entertainment", icon: "fa-film", color: "#D9829A", keywords: ["movie", "netflix", "spotify", "game", "party", "fest", "concert", "outing"] },
    { name: "Shopping", icon: "fa-bag-shopping", color: "#E27C73", keywords: ["shopping", "clothes", "shoes", "dress", "amazon", "flipkart", "tshirt"] },
    { name: "Health", icon: "fa-heart-pulse", color: "#E57373", keywords: ["medicine", "doctor", "hospital", "gym", "health", "pharmacy"] },
    { name: "Recharge & Bills", icon: "fa-mobile-screen", color: "#67B58A", keywords: ["recharge", "mobile", "wifi", "subscription", "sim", "bill"] },
];

export const DEFAULT_CATEGORY = { name: "Other", icon: "fa-tag", color: "#8A8078" };

export const ALL_CATEGORY_NAMES = [...CATEGORY_MAP.map((c) => c.name), DEFAULT_CATEGORY.name];

/* Recurring monthly essentials (rent, hostel, ...). */
export const FIXED_COST_CATEGORIES = [
    { name: "Rent / PG", icon: "fa-house" },
    { name: "Hostel fee", icon: "fa-building" },
    { name: "Utilities", icon: "fa-bolt" },
    { name: "Wi-Fi / Phone", icon: "fa-wifi" },
    { name: "Other", icon: "fa-tag" },
];

export const FIXED_COST_ICONS = {
    "Rent / PG": "fa-house",
    "Hostel fee": "fa-building",
    Utilities: "fa-bolt",
    "Wi-Fi / Phone": "fa-wifi",
    Other: "fa-repeat",
};
