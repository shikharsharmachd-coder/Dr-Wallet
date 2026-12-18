import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { getInitials } from "../utils/storage.js";
import { useScrollToHash } from "../hooks/useScrollToHash.js";
import EditProfileModal from "./EditProfileModal.jsx";
import ChangePasswordModal from "./ChangePasswordModal.jsx";

/*==========================================
  APP SHELL (laptop, signed-in pages)
  Dark sidebar on the left, the page on the right.
  Phones use the bottom-tab app instead.
==========================================*/

function NavItem({ to, icon, label, active, onClick }) {
    const inner = (
        <>
            <i className={`fa-solid ${icon}`}></i>
            <span>{label}</span>
        </>
    );
    if (onClick) {
        return (
            <button type="button" className={`ax-nav-item${active ? " active" : ""}`} onClick={onClick}>
                {inner}
            </button>
        );
    }
    return (
        <Link to={to} className={`ax-nav-item${active ? " active" : ""}`} aria-current={active ? "page" : undefined}>
            {inner}
        </Link>
    );
}

export default function AppShell({ children }) {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const { logout, getMenuName, getAccount } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const { showToast } = useToast();
    const [sheet, setSheet] = useState(null); // "profile" | "password"
    const [collapsed, setCollapsed] = useState(false);
    useScrollToHash();
    const name = getMenuName();
    const account = getAccount() || {};

    const scrollTo = (id) => {
        if (pathname !== "/dashboard") return navigate(`/dashboard#${id}`);
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    return (
        <div className={`ax${collapsed ? " ax-collapsed" : ""}`}>
            <aside className="ax-side" aria-label="App navigation">
                <div className="ax-brand">
                    <Link to="/home" className="ax-logo" aria-label="Dr. Wallet home page">
                        <i className="fa-solid fa-wallet"></i>
                        <span>Dr. Wallet</span>
                    </Link>
                    <button type="button" className="ax-collapse" onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
                        <i className={`fa-solid ${collapsed ? "fa-chevron-right" : "fa-chevron-left"}`}></i>
                    </button>
                </div>

                <nav className="ax-nav">
                    <span className="ax-nav-label">General</span>
                    <NavItem to="/dashboard" icon="fa-table-cells-large" label="Dashboard" active={pathname === "/dashboard"} />
                    <NavItem icon="fa-receipt" label="All spends" onClick={() => scrollTo("spends")} />
                    <NavItem to="/split" icon="fa-people-arrows" label="Split" active={pathname === "/split"} />

                    <span className="ax-nav-label">Account</span>
                    <NavItem icon="fa-user-pen" label="Edit profile" onClick={() => setSheet("profile")} />
                    <NavItem icon="fa-key" label="Password" onClick={() => setSheet("password")} />
                    <NavItem icon={theme === "dark" ? "fa-sun" : "fa-moon"} label={theme === "dark" ? "Light mode" : "Dark mode"} onClick={toggleTheme} />

                    <span className="ax-nav-label">More</span>
                    <NavItem to="/home" icon="fa-globe" label="Home page" />
                    <NavItem to="/about" icon="fa-circle-info" label="About" />
                    <NavItem to="/contact" icon="fa-headset" label="Help" />
                </nav>

                <div className="ax-side-foot">
                    <div className="ax-user">
                        <span className="ax-avatar">{getInitials(name)}</span>
                        <span className="ax-user-text">
                            <b>{account.name || name}</b>
                            <small>{account.college || (account.username ? `@${account.username}` : account.email)}</small>
                        </span>
                    </div>
                    <NavItem
                        icon="fa-right-from-bracket"
                        label="Log out"
                        onClick={() => {
                            showToast("You have been successfully logged out", "info");
                            logout();
                            navigate("/home");
                        }}
                    />
                </div>
            </aside>

            <div className="ax-page">{children}</div>

            {sheet === "profile" && <EditProfileModal onClose={() => setSheet(null)} />}
            {sheet === "password" && <ChangePasswordModal onClose={() => setSheet(null)} />}
        </div>
    );
}
