import { useEffect, useState } from 'react';

interface JsonState<T> {
    data: T | null;
    loading: boolean;
    error: string | null;
}

/** Fetch JSON from a same-origin GET endpoint whenever the URL changes; pass `null` to skip. */
export function useJson<T>(url: string | null): JsonState<T> {
    const [state, setState] = useState<JsonState<T>>({ data: null, loading: false, error: null });

    useEffect(() => {
        if (url === null) {
            setState({ data: null, loading: false, error: null });

            return;
        }

        const controller = new AbortController();
        setState((current) => ({ ...current, loading: true, error: null }));

        fetch(url, {
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            credentials: 'same-origin',
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok) {
                    const body = (await response.json().catch(() => null)) as { message?: string } | null;
                    throw new Error(body?.message ?? `Permintaan gagal (${response.status}).`);
                }

                return (await response.json()) as T;
            })
            .then((data) => setState({ data, loading: false, error: null }))
            .catch((error: unknown) => {
                if (controller.signal.aborted) {
                    return;
                }

                setState({ data: null, loading: false, error: error instanceof Error ? error.message : 'Terjadi kesalahan.' });
            });

        return () => controller.abort();
    }, [url]);

    return state;
}
