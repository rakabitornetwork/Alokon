import { Boxes } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { SearchInput } from '@/components/search-input';
import { ExpiryBadge } from '@/components/status-badges';
import { Card, CardContent } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFilters } from '@/hooks/use-filters';
import AppLayout from '@/layouts/app-layout';
import { routes } from '@/lib/routes';
import { cn, formatCurrency, formatDate, formatNumber } from '@/lib/utils';
import type { ContraceptiveBatch, ContraceptiveOption, Paginated } from '@/types';

type BatchStatus = 'in_stock' | 'expiring' | 'expired' | 'empty';

interface BatchesProps {
    batches: Paginated<ContraceptiveBatch>;
    filters: { search: string; contraceptive_id: number | null; status: BatchStatus };
    contraceptives: ContraceptiveOption[];
}

const statuses: { value: BatchStatus; label: string }[] = [
    { value: 'in_stock', label: 'Masih ada stok' },
    { value: 'expiring', label: 'ED ≤ 90 hari' },
    { value: 'expired', label: 'Sudah kedaluwarsa' },
    { value: 'empty', label: 'Stok habis' },
];

export default function BatchesIndex({ batches, filters: initialFilters, contraceptives }: BatchesProps) {
    const { filters, setFilter } = useFilters(routes.batches.index, initialFilters);

    return (
        <AppLayout title="Batch & Kedaluwarsa">
            <PageHeader title="Manajemen Batch & Kedaluwarsa" description="Diurutkan berdasarkan tanggal kedaluwarsa terdekat (FEFO)." />

            <Card>
                <CardContent className="flex flex-col gap-4 px-0">
                    <div className="flex flex-wrap items-center gap-3 px-5">
                        <SearchInput value={filters.search} onChange={(value) => setFilter('search', value)} placeholder="Cari no. batch atau nama…" />
                        <NativeSelect
                            value={filters.contraceptive_id ?? ''}
                            onChange={(event) => setFilter('contraceptive_id', event.target.value ? Number(event.target.value) : null)}
                            className="w-full sm:w-64"
                            aria-label="Filter ALOKON"
                        >
                            <option value="">Semua ALOKON</option>
                            {contraceptives.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.code} — {item.name}
                                </option>
                            ))}
                        </NativeSelect>
                        <div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
                            {statuses.map((status) => (
                                <button
                                    key={status.value}
                                    onClick={() => setFilter('status', status.value)}
                                    className={cn(
                                        'rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground',
                                        filters.status === status.value && 'bg-card text-foreground shadow-xs',
                                    )}
                                >
                                    {status.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {batches.data.length === 0 ? (
                        <EmptyState title="Tidak ada batch" description="Tidak ada batch yang cocok dengan filter." icon={Boxes} />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="pl-5">No. Batch</TableHead>
                                    <TableHead>ALOKON</TableHead>
                                    <TableHead>Kedaluwarsa</TableHead>
                                    <TableHead>Status ED</TableHead>
                                    <TableHead className="text-right">Awal</TableHead>
                                    <TableHead className="text-right">Sisa</TableHead>
                                    <TableHead className="pr-5 text-right">Harga Satuan</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {batches.data.map((batch) => (
                                    <TableRow key={batch.id}>
                                        <TableCell className="pl-5 font-mono text-xs">{batch.batch_number}</TableCell>
                                        <TableCell>
                                            <p className="font-medium">{batch.contraceptive?.name}</p>
                                            <p className="text-xs text-muted-foreground">{batch.contraceptive?.code}</p>
                                        </TableCell>
                                        <TableCell>{formatDate(batch.expired_date)}</TableCell>
                                        <TableCell>
                                            <ExpiryBadge days={batch.days_to_expiry} />
                                        </TableCell>
                                        <TableCell className="text-right text-muted-foreground tabular-nums">{formatNumber(batch.initial_qty)}</TableCell>
                                        <TableCell className="text-right font-semibold tabular-nums">
                                            {formatNumber(batch.current_qty)} <span className="text-xs font-normal text-muted-foreground">{batch.contraceptive?.unit_label}</span>
                                        </TableCell>
                                        <TableCell className="pr-5 text-right tabular-nums">{formatCurrency(batch.unit_price)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                    <Pagination paginator={batches} />
                </CardContent>
            </Card>
        </AppLayout>
    );
}
