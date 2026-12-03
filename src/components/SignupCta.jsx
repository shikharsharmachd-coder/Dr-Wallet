import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

/**
 * A "sign up" call-to-action. Once the user is logged in it turns
 * into a "Go to Dashboard" link instead (like .js-signup-cta before).
 * `plain` = a footer text link without button classes.
 */
export default function SignupCta({ className = "btn btn-primary", plain = false, children }) {
    const { session } = useAuth();
    const baseClass = plain ? "" : className;

    if (session) {
        return (
            <Link to="/dashboard" className={`${baseClass} cta-disabled`.trim()}>
                <i className="fa-solid fa-circle-check"></i> Go to Dashboard
            </Link>
        );
    }

    return (
        <Link to="/signup" className={baseClass || undefined}>
            {children}
        </Link>
    );
}
