import { Navigate } from "react-router-dom";
import AppShell from "../components/AppShell.jsx";
import SplitView from "../components/split/SplitView.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useDashData } from "../hooks/useDashData.js";
import { useIsPhone } from "../hooks/useIsPhone.js";
import { usePageStyles, usePageTitle } from "../hooks/usePageStyles.js";
import { buildExpense, inr } from "../utils/dashboard.js";
import appCss from "../styles/app-shell.css?inline";

/** Split with friends on laptops. Phones use the Split tab in the app. */
export default function Split() {
    usePageStyles(appCss);
    usePageTitle("Split with friends | Dr. Wallet");
    const isPhone = useIsPhone();
    const { session } = useAuth();
    const { showToast } = useToast();
    const [, update] = useDashData(session?.id, session?.email, (msg) => showToast(msg, "error"));

    if (isPhone) return <Navigate to="/dashboard#split" replace />;

    const logShare = (title, share) => {
        update((d) => ({ ...d, expenses: [buildExpense(title, share, d.expenses), ...d.expenses] }));
        showToast(`Your share ₹${inr(share)} added to your spends`, "success");
    };

    return (
        <AppShell>
            <main className="ax-split">
                <SplitView userId={session?.id} onLogShare={logShare} />
            </main>
        </AppShell>
    );
}
