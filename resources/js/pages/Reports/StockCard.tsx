import { FileDown, FileText, ScrollText } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { FormField } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { TransactionTypeBadge } from '@/components/status-badges';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFilters } from '@/hooks/use-filters';
import AppLayout from '@/layouts/app-layout';
import { routes, withQuery } from '@/lib/routes';
import { formatDate, formatNumber } from '@/lib/utils';
import type { Contraceptive, ContraceptiveBatch, ContraceptiveOption, StockCardReport } from '@/types';

interface StockCardProps {
    filters: { contraceptive_id: number | null; batch_id: number | null; date_from: string; date_to: string };
    contraceptives: ContraceptiveOption[];
    contraceptive: Contraceptive | null;
    batches: ContraceptiveBatch[];
    report: StockCardReport | null;
}

export default function StockCard({ filters: initialFilters, contraceptives, contraceptive, batches, report }: StockCardProps) {
    const { filters, setFilter } = useFilters(routes.reports.stockCard, initialFilters);
    const exportUrl = (format: 'csv' | 'pdf') => withQuery(routes.reports.stockCardExport, { ...filters, format });

    return (
        <AppLayout title="Kartu Stok">
            <PageHeader
                title="Laporan Kartu Stok"
                description="Riwayat mutasi per item dan per batch beserta saldo berjalan."
                actions={
                    contraceptive && (
                        <>
                            <Button variant="outline" asChild>
                                <a href={exportUrl('csv')}>
                                    <FileDown /> Excel / CSV
                                </a>
                            </Button>
                            <Button variant="outline" asChild>
                                <a href={exportUrl('pdf')} target="_blank" rel="noreferrer">
                                    <FileText /> PDF
                                </a>
                            </Button>
                        </>
                    )
                }
            />

            <Card>
                <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <FormField label="ALOKON" htmlFor="contraceptive_id">
                        <NativeSelect
                            id="contraceptive_id"
                            value={filters.contraceptive_id ?? ''}
                            onChange={(event) => {
                                setFilter('batch_id', null);
                                setFilter('contraceptive_id', event.target.value ? Number(event.target.value) : null);
                            }}
                        >
                            <option value="">Pilih ALOKON…</option>
                            {contraceptives.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.code} — {item.name}
                                </option>
                            ))}
                        </NativeSelect>
                    </FormField>
                    <FormField label="Batch" htmlFor="batch_id">
                        <NativeSelect id="batch_id" value={filters.batch_id ?? ''} onChange={(event) => setFilter('batch_id', event.target.value ? Number(event.target.value) : null)} disabled={!contraceptive}>
                            <option value="">Semua batch</option>
                            {batches.map((batch) => (
                                <option key={batch.id} value={batch.id}>
                                    {batch.batch_number} (ED {formatDate(batch.expired_date)})
                                </option>
                            ))}
                        </NativeSelect>
                    </FormField>
                    <FormField label="Dari Tanggal" htmlFor="date_from">
                        <Input id="date_from" type="date" value={filters.date_from} onChange={(event) => setFilter('date_from', event.target.value)} />
                    </FormField>
                    <FormField label="Sampai Tanggal" htmlFor="date_to">
                        <Input id="date_to" type="date" value={filters.date_to} onChange={(event) => setFilter('date_to', event.target.value)} />
                    </FormField>
                </CardContent>
            </Card>

            {!contraceptive || !report ? (
                <Card>
                    <EmptyState title="Pilih ALOKON" description="Pilih item untuk menampilkan kartu stok." icon={ScrollText} />
                </Card>
            ) : (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <StatCard label="Saldo Awal" value={formatNumber(report.opening_balance)} hint={contraceptive.unit_label} icon={ScrollText} />
                        <StatCard label="Total Masuk" value={formatNumber(report.total_in)} hint="penerimaan + penyesuaian (+)" icon={ScrollText} tone="success" />
                        <StatCard label="Total Keluar" value={formatNumber(report.total_out)} hint="distribusi, pemusnahan, penyesuaian (−)" icon={ScrollText} tone="warning" />
                        <StatCard label="Saldo Akhir" value={formatNumber(report.closing_balance)} hint={`Stok saat ini: ${formatNumber(contraceptive.total_stock ?? 0)}`} icon={ScrollText} />
                    </div>

                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {contraceptive.code} — {contraceptive.name}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="px-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="pl-5">Tanggal</TableHead>
                                        <TableHead>No. Dokumen</TableHead>
                                        <TableHead>Jenis</TableHead>
                                        <TableHead>Keterangan</TableHead>
                                        <TableHead>Batch</TableHead>
                                        <TableHead className="text-right">Masuk</TableHead>
                                        <TableHead className="text-right">Keluar</TableHead>
                                        <TableHead className="pr-5 text-right">Saldo</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    <TableRow className="bg-muted/30">
                                        <TableCell colSpan={7} className="pl-5 italic text-muted-foreground">
                                            Saldo awal per {formatDate(filters.date_from)}
                                        </TableCell>
                                        <TableCell className="pr-5 text-right font-semibold tabular-nums">{formatNumber(report.opening_balance)}</TableCell>
                                    </TableRow>
                                    {report.rows.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                                                Tidak ada mutasi pada periode ini.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        report.rows.map((row, index) => (
                                            <TableRow key={`${row.reference_number}-${index}`}>
                                                <TableCell className="pl-5 whitespace-nowrap">{formatDate(row.date)}</TableCell>
                                                <TableCell className="font-mono text-xs">{row.reference_number}</TableCell>
                                                <TableCell>
                                                    <TransactionTypeBadge type={row.type} label={row.type_label} />
                                                </TableCell>
                                                <TableCell className="max-w-56 truncate">{row.description}</TableCell>
                                                <TableCell>
                                                    <p className="font-mono text-xs">{row.batch_number}</p>
                                                    <p className="text-[11px] text-muted-foreground">ED {formatDate(row.expired_date)}</p>
                                                </TableCell>
                                                <TableCell className="text-right text-success tabular-nums">{row.in ? formatNumber(row.in) : ''}</TableCell>
                                                <TableCell className="text-right text-destructive tabular-nums">{row.out ? formatNumber(row.out) : ''}</TableCell>
                                                <TableCell className="pr-5 text-right font-semibold tabular-nums">{formatNumber(row.balance)}</TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                                <TableFooter>
                                    <TableRow>
                                        <TableCell colSpan={5} className="pl-5 text-right">
                                            Total / Saldo Akhir
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">{formatNumber(report.total_in)}</TableCell>
                                        <TableCell className="text-right tabular-nums">{formatNumber(report.total_out)}</TableCell>
                                        <TableCell className="pr-5 text-right tabular-nums">{formatNumber(report.closing_balance)}</TableCell>
                                    </TableRow>
                                </TableFooter>
                            </Table>
                        </CardContent>
                    </Card>
                </>
            )}
        </AppLayout>
    );
}
