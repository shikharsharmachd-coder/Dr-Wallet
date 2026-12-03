import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * On every navigation: jump to the #section in the URL if there is one
 * (e.g. /home#features), otherwise start at the top of the page.
 */
export function useScrollToHash() {
    const { pathname, hash } = useLocation();

    useEffect(() => {
        if (hash) {
            const el = document.getElementById(hash.slice(1));
            if (el) {
                el.scrollIntoView({ behavior: "smooth" });
                return;
            }
        }
        window.scrollTo(0, 0);
    }, [pathname, hash]);
}
