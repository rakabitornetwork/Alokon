import { Link } from '@inertiajs/react';
import { CalendarClock } from 'lucide-react';
import { useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { ExpiryBadge } from '@/components/status-badges';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { routes, withQuery } from '@/lib/routes';
import { cn, formatDate, formatNumber } from '@/lib/utils';
import type { ContraceptiveBatch } from '@/types';

type Window = 'expired' | 30 | 60 | 90;

const windows: { value: Window; label: string }[] = [
    { value: 30, label: '≤ 30 hari' },
    { value: 60, label: '31–60 hari' },
    { value: 90, label: '61–90 hari' },
    { value: 'expired', label: 'Sudah ED' },
];

function inWindow(batch: ContraceptiveBatch, window: Window): boolean {
    const days = batch.days_to_expiry;

    switch (window) {
        case 'expired':
            return days < 0;
        case 30:
            return days >= 0 && days <= 30;
        case 60:
            return days > 30 && days <= 60;
        case 90:
            return days > 60 && days <= 90;
    }
}

export function ExpiryAlerts({ batches }: { batches: ContraceptiveBatch[] }) {
    const [active, setActive] = useState<Window>(30);
    const visible = batches.filter((batch) => inWindow(batch, active));

    return (
        <Card>
            <CardHeader>
                <div>
                    <CardTitle className="flex items-center gap-2">
                        <CalendarClock className="size-4 text-destructive" /> Peringatan Kedaluwarsa
                    </CardTitle>
                    <CardDescription>Batch dengan sisa stok yang mendekati atau melewati tanggal ED</CardDescription>
                </div>
                <Link href={withQuery(routes.batches.index, { status: 'expiring' })} className="text-sm font-medium text-primary hover:underline">
                    Lihat semua
                </Link>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 sm:grid-cols-4" role="tablist">
                    {windows.map((window) => {
                        const count = batches.filter((batch) => inWindow(batch, window.value)).length;

                        return (
                            <button
                                key={window.label}
                                role="tab"
                                aria-selected={active === window.value}
                                onClick={() => setActive(window.value)}
                                className={cn(
                                    'flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors',
                                    active === window.value && 'bg-card text-foreground shadow-xs',
                                )}
                            >
                                {window.label}
                                <span className={cn('rounded-full px-1.5 text-[10px]', count > 0 ? 'bg-destructive/15 text-destructive' : 'bg-background')}>{count}</span>
                            </button>
                        );
                    })}
                </div>

                {visible.length === 0 ? (
                    <EmptyState title="Tidak ada batch" description="Tidak ada batch berstok pada rentang ini." icon={CalendarClock} />
                ) : (
                    <ul className="flex max-h-80 flex-col divide-y overflow-y-auto">
                        {visible.map((batch) => (
                            <li key={batch.id} className="flex items-center justify-between gap-3 py-2.5">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium">{batch.contraceptive?.name}</p>
                                    <p className="text-xs text-muted-foreground">
                                        Batch <span className="font-mono">{batch.batch_number}</span> · ED {formatDate(batch.expired_date)}
                                    </p>
                                </div>
                                <div className="flex shrink-0 flex-col items-end gap-1">
                                    <ExpiryBadge days={batch.days_to_expiry} />
                                    <span className="text-xs text-muted-foreground tabular-nums">
                                        {formatNumber(batch.current_qty)} {batch.contraceptive?.unit_label}
                                    </span>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}
