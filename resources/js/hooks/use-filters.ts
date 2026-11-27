import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

import { useDebouncedValue } from '@/hooks/use-debounced-value';

type FilterValue = string | number | boolean | null;

/**
 * Keep table filters in local state and sync them to the query string via Inertia.
 * Text search is debounced; other filters apply immediately.
 */
export function useFilters<T extends Record<string, FilterValue>>(url: string, initial: T) {
    const [filters, setFilters] = useState<T>(initial);
    const debouncedFilters = useDebouncedValue(filters, 350);
    const isFirstRender = useRef(true);

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;

            return;
        }

        const query: Record<string, string> = {};

        for (const [key, value] of Object.entries(debouncedFilters)) {
            if (value !== null && value !== '' && value !== false) {
                query[key] = value === true ? '1' : String(value);
            }
        }

        router.get(url, query, { preserveState: true, preserveScroll: true, replace: true });
    }, [debouncedFilters, url]);

    const setFilter = <K extends keyof T>(key: K, value: T[K]) => {
        setFilters((current) => ({ ...current, [key]: value }));
    };

    const reset = () => setFilters(Object.fromEntries(Object.keys(initial).map((key) => [key, null])) as T);

    return { filters, setFilter, reset };
}
