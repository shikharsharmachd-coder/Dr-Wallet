import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

/** Guests are sent to the sign-in page instead of seeing the dashboard. */
export default function ProtectedRoute({ children }) {
    const { session } = useAuth();
    if (!session) return <Navigate to="/signin" replace />;
    return children;
}
