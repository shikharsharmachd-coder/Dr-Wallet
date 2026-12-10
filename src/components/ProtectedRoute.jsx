import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

/** Guests are sent to the sign-in page instead of seeing the dashboard. */
export default function ProtectedRoute({ children }) {
    const { session, ready } = useAuth();
    // Wait until Supabase has restored the login (takes a moment after a refresh).
    if (!ready) {
        return (
            <p style={{ padding: "4rem 1rem", textAlign: "center", opacity: 0.7 }} role="status">
                Loading your wallet…
            </p>
        );
    }
    if (!session) return <Navigate to="/signin" replace />;
    return children;
}
