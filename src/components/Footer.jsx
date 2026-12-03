import { Link } from "react-router-dom";
import SignupCta from "./SignupCta.jsx";

const SOCIAL_LINKS = [
    { label: "Instagram", icon: "fa-instagram" },
    { label: "Twitter", icon: "fa-twitter" },
    { label: "LinkedIn", icon: "fa-linkedin-in" },
];

// The home page links to its own sections; the other pages link to the dashboard.
const EXPLORE_LINKS = {
    home: [
        { label: "Home", to: "/home#home" },
        { label: "Features", to: "/home#features" },
        { label: "Tracker", to: "/home#tracker" },
    ],
    default: [
        { label: "Home", to: "/home" },
        { label: "Dashboard", to: "/dashboard" },
        { label: "Features", to: "/home#features" },
    ],
};

export default function Footer({
    variant = "default",
    description = "A simple, student-first expense tracker built to make budgeting one less thing to stress about.",
    contactLabel = "Contact Us",
    madeFor = "for students who overspend on chai.",
}) {
    const explore = EXPLORE_LINKS[variant] || EXPLORE_LINKS.default;

    return (
        <footer className="site-footer">
            <div className="footer-top">
                <div className="footer-brand">
                    <Link to="/home" className="logo">
                        <i className="fa-solid fa-wallet"></i>
                        <span>Dr. Wallet</span>
                    </Link>
                    <p>{description}</p>
                    <div className="footer-social">
                        {SOCIAL_LINKS.map((s) => (
                            <a key={s.label} href="#" aria-label={s.label} onClick={(e) => e.preventDefault()}>
                                <i className={`fa-brands ${s.icon}`}></i>
                            </a>
                        ))}
                    </div>
                </div>

                <div className="footer-col">
                    <h4>Explore</h4>
                    <ul>
                        {explore.map((link) => (
                            <li key={link.label}><Link to={link.to}>{link.label}</Link></li>
                        ))}
                    </ul>
                </div>

                <div className="footer-col">
                    <h4>Account</h4>
                    <ul>
                        <li><SignupCta plain>Sign Up</SignupCta></li>
                        <li><Link to="/signin">Sign In</Link></li>
                    </ul>
                </div>

                <div className="footer-col">
                    <h4>Company</h4>
                    <ul>
                        <li><Link to="/about">About Us</Link></li>
                        <li><Link to="/contact">{contactLabel}</Link></li>
                    </ul>
                </div>
            </div>

            <div className="footer-bottom">
                <span>© 2026 Dr. Wallet. Built as a student project.</span>
                <span>
                    Made with <i className="fa-solid fa-heart" style={{ color: "#EF4444" }}></i> {madeFor}
                </span>
            </div>
        </footer>
    );
}
