import { useEffect, useRef } from "react";

/**
 * Scroll reveal: adds the "show" class to every element inside the
 * returned ref's container that matches `selector` once it scrolls into view.
 */
export function useReveal(selector) {
    const containerRef = useRef(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        const targets = container.querySelectorAll(selector);

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("show");
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.15 }
        );

        targets.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, [selector]);

    return containerRef;
}
