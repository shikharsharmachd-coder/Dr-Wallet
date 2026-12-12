import { useEffect, useState } from "react";

const QUERY = "(max-width: 640px)";

/** True on phone-sized screens. Re-renders when the screen size crosses 640px. */
export function useIsPhone() {
    const [isPhone, setIsPhone] = useState(() => window.matchMedia(QUERY).matches);

    useEffect(() => {
        const mq = window.matchMedia(QUERY);
        const onChange = () => setIsPhone(mq.matches);
        mq.addEventListener("change", onChange);
        return () => mq.removeEventListener("change", onChange);
    }, []);

    return isPhone;
}
