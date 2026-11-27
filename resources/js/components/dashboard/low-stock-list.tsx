import { Link } from '@inertiajs/react';
import { PackageX } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { StockBadge } from '@/components/status-badges';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { routes, withQuery } from '@/lib/routes';
import { formatNumber } from '@/lib/utils';
import type { Contraceptive } from '@/types';

export function LowStockList({ items }: { items: Contraceptive[] }) {
    return (
        <Card>
            <CardHeader>
                <div>
                    <CardTitle className="flex items-center gap-2">
                        <PackageX className="size-4 text-amber-600 dark:text-warning" /> Stok Menipis
                    </CardTitle>
                    <CardDescription>Stok layak pakai di bawah batas minimum</CardDescription>
                </div>
                <Link href={withQuery(routes.contraceptives.index, { low_stock: true })} className="text-sm font-medium text-primary hover:underline">
                    Lihat semua
                </Link>
            </CardHeader>
            <CardContent>
                {items.length === 0 ? (
                    <EmptyState title="Semua stok aman" description="Tidak ada ALOKON di bawah stok minimum." icon={PackageX} />
                ) : (
                    <ul className="flex flex-col divide-y">
                        {items.map((item) => {
                            const stock = item.usable_stock ?? 0;
                            const ratio = item.min_stock > 0 ? Math.min(100, (stock / item.min_stock) * 100) : 100;

                            return (
                                <li key={item.id} className="flex flex-col gap-1.5 py-2.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium">{item.name}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {item.code} · {item.category?.name}
                                            </p>
                                        </div>
                                        <StockBadge stock={stock} minStock={item.min_stock} />
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                            <div className="h-full rounded-full bg-warning" style={{ width: `${ratio}%` }} />
                                        </div>
                                        <span className="text-xs text-muted-foreground tabular-nums">
                                            {formatNumber(stock)} / {formatNumber(item.min_stock)} {item.unit_label}
                                        </span>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}
