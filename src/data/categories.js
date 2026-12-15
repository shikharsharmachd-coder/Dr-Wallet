/*
  Smart category detection: keywords → category, icon and colour.
  - One word ("pasta") matches that word, its plural ("pastas"), or the
    start of it while typing ("pas").
  - A phrase with a space ("water bill") matches the whole phrase and
    wins over single words, so "water bill" is a bill, not a drink.
  - Categories are checked top to bottom; the first match wins.
*/
export const CATEGORY_MAP = [
    {
        name: "Food & Mess", icon: "fa-utensils", color: "#E6B85C",
        keywords: [
            "food", "mess", "meal", "lunch", "dinner", "breakfast", "brunch", "thali", "dhaba", "canteen",
            "tiffin", "cafeteria", "restaurant", "hotel", "zomato", "swiggy", "biryani", "pasta", "noodles",
            "rice", "fried rice", "dal", "roti", "chapati", "paratha", "naan", "kulcha", "paneer", "chicken",
            "mutton", "egg", "omelette", "fish", "curry", "sabzi", "rajma", "chole", "chhole", "idli",
            "dosa", "uttapam", "vada", "upma", "poha", "khichdi", "pulao", "manchurian", "chowmein",
            "thukpa", "salad", "soup", "wrap", "roll", "kathi", "shawarma", "kebab", "tandoori", "pav bhaji",
            "pav", "misal", "grocery", "groceries", "vegetables", "veggies", "fruit", "fruits", "milk",
            "bread", "curd", "dahi", "butter", "atta", "blinkit", "zepto", "instamart", "bigbasket",
        ],
    },
    {
        name: "Coffee & Tea", icon: "fa-mug-hot", color: "#D89B72",
        keywords: [
            "coffee", "cold coffee", "filter coffee", "chai", "tea", "green tea", "latte", "cappuccino",
            "espresso", "mocha", "americano", "starbucks", "ccd", "kulhad",
        ],
    },
    {
        name: "Snacks", icon: "fa-burger", color: "#F08A5D",
        keywords: [
            "snack", "chips", "maggi", "samosa", "momo", "burger", "pizza", "fries", "sandwich", "icecream",
            "ice cream", "kachori", "pakora", "pakoda", "bhel", "panipuri", "pani puri", "golgappa",
            "gol gappa", "puchka", "chaat", "vadapav", "vada pav", "dabeli", "frankie", "nachos", "popcorn",
            "biscuit", "cookie", "chocolate", "candy", "cake", "pastry", "donut", "doughnut", "brownie",
            "muffin", "kurkure", "lays", "namkeen", "dominos", "mcdonalds", "kfc", "subway", "waffle",
            "kulfi", "dessert", "sweets", "mithai", "jalebi", "gulab jamun", "rasgulla", "ladoo",
        ],
    },
    {
        name: "Drinks", icon: "fa-bottle-water", color: "#63B7A4",
        keywords: [
            "juice", "cold drink", "coke", "pepsi", "soda", "drink", "shake", "milkshake", "lassi",
            "smoothie", "water", "bisleri", "sprite", "fanta", "limca", "thums up", "redbull", "red bull",
            "energy drink", "lemonade", "nimbu pani", "shikanji", "coconut water", "buttermilk", "chaas",
            "mojito",
        ],
    },
    {
        name: "Transport", icon: "fa-bus", color: "#f0ed6b",
        keywords: [
            "bus", "bus pass", "auto", "cab", "uber", "ola", "metro", "train", "fuel", "petrol", "diesel",
            "rickshaw", "e rickshaw", "rapido", "taxi", "toll", "parking", "flight", "irctc", "railway",
            "bike", "scooty", "scooter", "cycle", "travel", "fare", "redbus",
        ],
    },
    {
        name: "Books & Stationery", icon: "fa-book", color: "#B79AD6",
        keywords: [
            "book", "textbook", "notebook", "pen", "pencil", "stationery", "xerox", "print", "printout",
            "photocopy", "assignment", "register", "eraser", "sharpener", "marker", "highlighter", "file",
            "folder", "calculator", "journal", "notes", "lab coat", "lab record", "tuition", "coaching",
            "course",
        ],
    },
    {
        name: "Hostel & Rent", icon: "fa-house", color: "#75C49A",
        keywords: [
            "rent", "hostel", "hostel fee", "room", "pg", "maintenance", "laundry", "dhobi", "ironing",
            "deposit", "flat", "warden", "mattress", "bedsheet", "bucket",
        ],
    },
    {
        name: "Entertainment", icon: "fa-film", color: "#D9829A",
        keywords: [
            "movie", "cinema", "pvr", "inox", "bookmyshow", "netflix", "spotify", "prime", "hotstar",
            "youtube premium", "game", "gaming", "steam", "bgmi", "party", "fest", "concert", "outing",
            "bowling", "arcade", "club", "trip", "treat", "birthday",
        ],
    },
    {
        name: "Shopping", icon: "fa-bag-shopping", color: "#E27C73",
        keywords: [
            "shopping", "clothes", "shoes", "dress", "amazon", "flipkart", "myntra", "meesho", "ajio",
            "tshirt", "t shirt", "shirt", "jeans", "kurta", "jacket", "hoodie", "bag", "watch", "earphones",
            "headphones", "earbuds", "charger", "cable", "gift", "cosmetics", "shampoo", "soap",
            "toothpaste", "toothbrush", "deodorant", "perfume", "haircut", "salon", "toiletries",
            "detergent",
        ],
    },
    {
        name: "Health", icon: "fa-heart-pulse", color: "#E57373",
        keywords: [
            "medicine", "doctor", "hospital", "clinic", "gym", "health", "pharmacy", "chemist", "dentist",
            "checkup", "protein", "vitamins", "tablets", "mask", "bandage", "paracetamol", "crocin", "dolo",
            "eye drops", "physio", "yoga",
        ],
    },
    {
        name: "Recharge & Bills", icon: "fa-mobile-screen", color: "#67B58A",
        keywords: [
            "recharge", "mobile", "wifi", "wi fi", "subscription", "sim", "bill", "jio", "airtel", "vi",
            "bsnl", "broadband", "electricity", "gas", "cylinder", "dth", "internet", "postpaid", "prepaid",
            "water bill", "phone bill", "data pack",
        ],
    },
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
