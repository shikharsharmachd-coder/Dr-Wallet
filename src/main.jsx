import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

// Shared styles, loaded on every page (same order as the original site).
// Page-specific CSS is attached by each page through usePageStyles().
import "./styles/variables.css";
import "./styles/navbar.css";
import "./styles/footer.css";
import "./styles/components.css";
import "./styles/money.css";

import App from "./App.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import { ToastProvider } from "./context/ToastContext.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";

createRoot(document.getElementById("root")).render(
    <StrictMode>
        {/* basename = "/Dr-Wallet/" on GitHub Pages, "/" on Vercel and locally */}
        <BrowserRouter basename={import.meta.env.BASE_URL}>
            <ThemeProvider>
                <ToastProvider>
                    <AuthProvider>
                        <App />
                    </AuthProvider>
                </ToastProvider>
            </ThemeProvider>
        </BrowserRouter>
    </StrictMode>
);
