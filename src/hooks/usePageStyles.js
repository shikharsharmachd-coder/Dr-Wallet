import { useEffect, useLayoutEffect } from "react";

/**
 * Attaches a page's own stylesheets while that page is on screen,
 * and removes them when you leave it — just like the original site,
 * where every HTML page linked only the CSS it needed.
 * (Import the CSS with "?inline" to get it as a string.)
 */
export function usePageStyles(...cssTexts) {
    useLayoutEffect(() => {
        const tags = cssTexts.map((css) => {
            const style = document.createElement("style");
            style.setAttribute("data-page-style", "");
            style.textContent = css;
            document.head.appendChild(style);
            return style;
        });
        return () => tags.forEach((tag) => tag.remove());
    }, []);
}

/** Sets the browser tab title for a page. */
export function usePageTitle(title) {
    useEffect(() => {
        document.title = title;
    }, [title]);
}
