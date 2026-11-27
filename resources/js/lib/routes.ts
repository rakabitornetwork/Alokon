/** Typed URL builders mirroring the named routes in routes/web.php. */
export const routes = {
    login: '/login',
    logout: '/logout',
    dashboard: '/',
    categories: { index: '/categories', show: (id: number) => `/categories/${id}` },
    contraceptives: { index: '/contraceptives', show: (id: number) => `/contraceptives/${id}` },
    facilities: { index: '/facilities', show: (id: number) => `/facilities/${id}` },
    users: { index: '/users', show: (id: number) => `/users/${id}` },
    updates: { index: '/updates', check: '/updates/check', status: '/updates/status', store: '/updates' },
    batches: { index: '/batches', lookup: '/batches/lookup' },
    transactions: {
        index: '/transactions',
        show: (id: number) => `/transactions/${id}`,
        document: (id: number) => `/transactions/${id}/document`,
    },
    stockIn: { create: '/stock-in/create', store: '/stock-in' },
    stockOut: { create: '/stock-out/create', store: '/stock-out', preview: '/stock-out/preview' },
    adjustments: { create: '/adjustments/create', store: '/adjustments' },
    disposals: { create: '/disposals/create', store: '/disposals' },
    reports: {
        stockCard: '/reports/stock-card',
        stockCardExport: '/reports/stock-card/export',
        mutation: '/reports/mutation',
        mutationExport: '/reports/mutation/export',
    },
} as const;

type QueryValue = string | number | boolean | null | undefined;

/** Append non-empty query parameters to a path. */
export function withQuery(path: string, params: Record<string, QueryValue>): string {
    const query = new URLSearchParams();

    for (const [key, value] of Object.entries(params)) {
        if (value === null || value === undefined || value === '' || value === false) {
            continue;
        }

        query.set(key, value === true ? '1' : String(value));
    }

    const queryString = query.toString();

    return queryString ? `${path}?${queryString}` : path;
}
