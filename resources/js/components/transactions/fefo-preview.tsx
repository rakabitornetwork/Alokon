import { AlertTriangle, LoaderCircle, Sparkles } from 'lucide-react';

import { ExpiryBadge } from '@/components/status-badges';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useJson } from '@/hooks/use-json';
import { routes, withQuery } from '@/lib/routes';
import { formatDate, formatNumber } from '@/lib/utils';
import type { FefoPreview as FefoPreviewData } from '@/types';

/** Live FEFO suggestion: which batches the server will consume for this line. */
export function FefoPreview({ contraceptiveId, quantity }: { contraceptiveId: string; quantity: number }) {
    const debouncedQuantity = useDebouncedValue(quantity, 400);
    const url = contraceptiveId && debouncedQuantity > 0 ? withQuery(routes.stockOut.preview, { contraceptive_id: contraceptiveId, quantity: debouncedQuantity }) : null;
    const { data, loading, error } = useJson<FefoPreviewData>(url);

    if (!url) {
        return null;
    }

    if (loading && !data) {
        return (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <LoaderCircle className="size-3 animate-spin" /> Menghitung alokasi FEFO…
            </p>
        );
    }

    if (error) {
        return <p className="text-xs text-destructive">{error}</p>;
    }

    if (!data) {
        return null;
    }

    return (
        <div className="flex flex-col gap-1.5 rounded-md border border-dashed bg-card p-2.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-primary">
                <Sparkles className="size-3.5" /> Saran FEFO — batch kedaluwarsa terdekat dipotong lebih dulu
            </p>
            {data.allocations.map((allocation) => (
                <div key={allocation.batch.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span>
                        <span className="font-mono font-medium">{allocation.batch.batch_number}</span>
                        <span className="text-muted-foreground"> · ED {formatDate(allocation.batch.expired_date)} · sisa {formatNumber(allocation.batch.current_qty)}</span>
                    </span>
                    <span className="flex items-center gap-2">
                        <ExpiryBadge days={allocation.batch.days_to_expiry} />
                        <span className="font-semibold tabular-nums">−{formatNumber(allocation.quantity)}</span>
                    </span>
                </div>
            ))}
            {data.shortage > 0 && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-destructive">
                    <AlertTriangle className="size-3.5" /> Stok layak pakai hanya {formatNumber(data.available)} — kurang {formatNumber(data.shortage)}.
                </p>
            )}
        </div>
    );
}
