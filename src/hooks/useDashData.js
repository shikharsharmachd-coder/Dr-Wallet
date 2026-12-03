import { useCallback, useState } from "react";
import { readJSON, writeJSON } from "../utils/storage.js";

/*==========================================
  Per-account dashboard data in localStorage:
  { budget, expenses, fixedCosts }
  Same key format as the original site.
==========================================*/

function loadData(key) {
    const data = readJSON(key, null) || { budget: null, expenses: [] };
    return {
        budget: data.budget || null,
        expenses: Array.isArray(data.expenses) ? data.expenses : [],
        fixedCosts: Array.isArray(data.fixedCosts) ? data.fixedCosts : [],
    };
}

export function useDashData(email) {
    const storageKey = `drwallet_records_${email || "guest"}`;
    const [state, setState] = useState(() => ({ key: storageKey, data: loadData(storageKey) }));

    // If the logged-in account changes, switch to that account's data.
    let data = state.data;
    if (state.key !== storageKey) {
        data = loadData(storageKey);
        setState({ key: storageKey, data });
    }
    const setData = useCallback((next) => setState({ key: storageKey, data: next }), [storageKey]);

    /**
     * Apply a change: `change(latestData)` returns the new data.
     * Always starts from what is saved, so it is safe to call later
     * (e.g. from an "Undo" toast after other edits).
     */
    const update = useCallback(
        (change) => {
            const next = change(loadData(storageKey));
            writeJSON(storageKey, next);
            setData(next);
            return next;
        },
        [storageKey, setData]
    );

    return [data, update];
}
