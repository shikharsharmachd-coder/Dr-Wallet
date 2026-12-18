import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
import UserMenu from "./UserMenu.jsx";

const NAV_LINKS = [
    { label: "Home", to: "/home#home", page: "/home" },
    { label: "About", to: "/about", page: "/about" },
    { label: "Features", to: "/home#features", guestOnly: true },
    { label: "Tracker", to: "/home#tracker", guestOnly: true },
    { label: "Contact", to: "/contact", page: "/contact" },
];

function AuthSlot() {
    const { session } = useAuth();
    if (session) return <UserMenu />;
    return (
        <>
            <Link to="/signin" className="btn btn-ghost">Sign In</Link>
            <Link to="/signup" className="btn btn-primary">Sign Up</Link>
        </>
    );
}

export default function Navbar() {
    const { session } = useAuth();
    const location = useLocation();
    const { pathname } = location;

    // The mobile menu remembers which navigation it was opened on, so it
    // closes by itself as soon as you move to another page or section.
    const [openOnKey, setOpenOnKey] = useState(null);
    const menuOpen = openOnKey === location.key;
    const setMenuOpen = (open) => setOpenOnKey(open ? location.key : null);

    return (
        <header className="site-header">
            <nav className="navbar">
                <Link to="/home" className="logo">
                    <i className="fa-solid fa-wallet"></i>
                    <span>Dr. Wallet</span>
                </Link>

                <input
                    type="checkbox"
                    id="nav-toggle"
                    className="nav-toggle"
                    checked={menuOpen}
                    onChange={(e) => setMenuOpen(e.target.checked)}
                />
                <label htmlFor="nav-toggle" className="nav-toggle-label">
                    <span></span><span></span><span></span>
                </label>

                <ul className="nav-links">
                    {NAV_LINKS.filter((link) => !(session && link.guestOnly)).map((link) => (
                        <li key={link.label}>
                            <Link to={link.to} className={link.page === pathname ? "active" : ""}>
                                {link.label}
                            </Link>
                        </li>
                    ))}
                    {session && (
                        <>
                            <li>
                                <Link to="/dashboard" className={pathname === "/dashboard" ? "active" : ""}>
                                    Dashboard
                                </Link>
                            </li>
                            <li>
                                <Link to="/split" className={pathname === "/split" ? "active" : ""}>
                                    Split
                                </Link>
                            </li>
                        </>
                    )}
                    <li className="mobile-auth-slot">
                        <div id="authSlotMobile">
                            <AuthSlot />
                        </div>
                    </li>
                </ul>

                <div className="nav-buttons">
                    <ThemeToggle />
                    <div id="authSlot">
                        <AuthSlot />
                    </div>
                </div>
            </nav>
        </header>
    );
}
