import { useTheme } from "../context/ThemeContext.jsx";

export default function ThemeToggle() {
    const { toggleTheme } = useTheme();
    return (
        <button type="button" className="theme-toggle" aria-label="Toggle dark mode" onClick={toggleTheme}>
            <i className="fa-solid fa-sun"></i>
            <i className="fa-solid fa-moon"></i>
        </button>
    );
}
