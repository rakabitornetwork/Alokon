import { Link } from '@inertiajs/react';
import { Eye, FileText, History, X } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { SearchInput } from '@/components/search-input';
import { TransactionTypeBadge } from '@/components/status-badges';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFilters } from '@/hooks/use-filters';
import AppLayout from '@/layouts/app-layout';
import { routes } from '@/lib/routes';
import { formatDate, formatNumber } from '@/lib/utils';
import type { Option, Paginated, StockTransaction, TransactionType } from '@/types';

interface TransactionsProps {
    transactions: Paginated<StockTransaction>;
    filters: { search: string; type: TransactionType | null; date_from: string | null; date_to: string | null };
    types: Option<TransactionType>[];
}

export default function TransactionsIndex({ transactions, filters: initialFilters, types }: TransactionsProps) {
    const { filters, setFilter, reset } = useFilters(routes.transactions.index, initialFilters);
    const hasFilters = Boolean(filters.search || filters.type || filters.date_from || filters.date_to);

    return (
        <AppLayout title="Riwayat Transaksi">
            <PageHeader title="Riwayat Transaksi" description="Seluruh mutasi stok: penerimaan, distribusi, opname, dan pemusnahan." />

            <Card>
                <CardContent className="flex flex-col gap-4 px-0">
                    <div className="flex flex-wrap items-center gap-3 px-5">
                        <SearchInput value={filters.search} onChange={(value) => setFilter('search', value)} placeholder="No. dokumen, faskes, sumber…" />
                        <NativeSelect value={filters.type ?? ''} onChange={(event) => setFilter('type', (event.target.value || null) as TransactionType | null)} className="w-full sm:w-52" aria-label="Jenis transaksi">
                            <option value="">Semua jenis</option>
                            {types.map((type) => (
                                <option key={type.value} value={type.value}>
                                    {type.label}
                                </option>
                            ))}
                        </NativeSelect>
                        <div className="flex items-center gap-2">
                            <Input type="date" value={filters.date_from ?? ''} onChange={(event) => setFilter('date_from', event.target.value || null)} className="w-40" aria-label="Dari tanggal" />
                            <span className="text-sm text-muted-foreground">s/d</span>
                            <Input type="date" value={filters.date_to ?? ''} onChange={(event) => setFilter('date_to', event.target.value || null)} className="w-40" aria-label="Sampai tanggal" />
                        </div>
                        {hasFilters && (
                            <Button variant="ghost" size="sm" onClick={reset}>
                                <X /> Reset
                            </Button>
                        )}
                    </div>

                    {transactions.data.length === 0 ? (
                        <EmptyState title="Tidak ada transaksi" icon={History} />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="pl-5">No. Referensi</TableHead>
                                    <TableHead>Tanggal</TableHead>
                                    <TableHead>Jenis</TableHead>
                                    <TableHead>Tujuan / Sumber</TableHead>
                                    <TableHead className="text-right">Item</TableHead>
                                    <TableHead className="text-right">Total Unit</TableHead>
                                    <TableHead>Petugas</TableHead>
                                    <TableHead className="pr-5 text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {transactions.data.map((transaction) => (
                                    <TableRow key={transaction.id}>
                                        <TableCell className="pl-5">
                                            <Link href={routes.transactions.show(transaction.id)} className="font-mono text-xs font-medium text-primary hover:underline">
                                                {transaction.reference_number}
                                            </Link>
                                            {transaction.document_number && <p className="text-[11px] text-muted-foreground">{transaction.document_number}</p>}
                                        </TableCell>
                                        <TableCell className="whitespace-nowrap">{formatDate(transaction.transaction_date)}</TableCell>
                                        <TableCell>
                                            <TransactionTypeBadge type={transaction.type} label={transaction.type_label} />
                                        </TableCell>
                                        <TableCell className="max-w-56 truncate">{transaction.facility?.name ?? transaction.source ?? '-'}</TableCell>
                                        <TableCell className="text-right tabular-nums">{transaction.items_count ?? 0}</TableCell>
                                        <TableCell className="text-right font-medium tabular-nums">{formatNumber(transaction.total_quantity ?? 0)}</TableCell>
                                        <TableCell className="text-muted-foreground">{transaction.user?.name}</TableCell>
                                        <TableCell className="pr-5">
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="icon-sm" asChild aria-label="Detail">
                                                    <Link href={routes.transactions.show(transaction.id)}>
                                                        <Eye />
                                                    </Link>
                                                </Button>
                                                <Button variant="ghost" size="icon-sm" asChild aria-label="Cetak PDF">
                                                    <a href={routes.transactions.document(transaction.id)} target="_blank" rel="noreferrer">
                                                        <FileText />
                                                    </a>
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                    <Pagination paginator={transactions} />
                </CardContent>
            </Card>
        </AppLayout>
    );
}
