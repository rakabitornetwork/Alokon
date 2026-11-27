import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatNumber } from '@/lib/utils';
import type { CategoryStock as CategoryStockRow } from '@/types';

/** Horizontal magnitude bars: one series, so the title names it and no legend is needed. */
export function CategoryStock({ data }: { data: CategoryStockRow[] }) {
    const max = Math.max(1, ...data.map((row) => row.total_stock));

    return (
        <Card>
            <CardHeader>
                <div>
                    <CardTitle>Stok Tersedia per Kategori</CardTitle>
                    <CardDescription>Unit belum kedaluwarsa</CardDescription>
                </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3.5">
                {data.map((row) => (
                    <div key={row.id} className="group flex flex-col gap-1.5" title={`${row.name}: ${formatNumber(row.total_stock)} unit`}>
                        <div className="flex items-baseline justify-between gap-2 text-sm">
                            <span className="font-medium">{row.name}</span>
                            <span className="text-muted-foreground tabular-nums">
                                <span className="font-semibold text-foreground">{formatNumber(row.total_stock)}</span> · {row.item_count} item
                            </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-series-1 transition-[width] group-hover:opacity-85" style={{ width: `${(row.total_stock / max) * 100}%` }} />
                        </div>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
}
