import { FileDown, FileText } from 'lucide-react';
import { useState } from 'react';

import { FormField } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { SearchInput } from '@/components/search-input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFilters } from '@/hooks/use-filters';
import AppLayout from '@/layouts/app-layout';
import { routes, withQuery } from '@/lib/routes';
import { cn, formatNumber } from '@/lib/utils';
import type { MutationRow } from '@/types';

type NumericColumn = 'opening' | 'received' | 'distributed' | 'disposed' | 'adjusted' | 'closing';

const columns: { key: NumericColumn; label: string }[] = [
    { key: 'opening', label: 'Saldo Awal' },
    { key: 'received', label: 'Penerimaan' },
    { key: 'distributed', label: 'Pengeluaran' },
    { key: 'disposed', label: 'Rusak/ED' },
    { key: 'adjusted', label: 'Penyesuaian' },
    { key: 'closing', label: 'Saldo Akhir' },
];

export default function Mutation({ filters: initialFilters, rows }: { filters: { month: string }; rows: MutationRow[] }) {
    const { filters, setFilter } = useFilters(routes.reports.mutation, initialFilters);
    const [search, setSearch] = useState('');
    const keyword = search.trim().toLowerCase();
    const visibleRows = keyword ? rows.filter((row) => `${row.code} ${row.name} ${row.category}`.toLowerCase().includes(keyword)) : rows;
    const total = (key: NumericColumn) => visibleRows.reduce((sum, row) => sum + row[key], 0);
    const exportUrl = (format: 'csv' | 'pdf') => withQuery(routes.reports.mutationExport, { month: filters.month, format });

    return (
        <AppLayout title="Mutasi Bulanan">
            <PageHeader
                title="Laporan Mutasi Bulanan"
                description="Format standar pelaporan logistik KB: saldo awal, penerimaan, pengeluaran, rusak/ED, dan saldo akhir."
                actions={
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
                }
            />

            <Card>
                <CardContent className="flex flex-col gap-4 px-0">
                    <div className="flex flex-wrap items-end gap-3 px-5">
                        <FormField label="Bulan Laporan" htmlFor="month">
                            <Input id="month" type="month" value={filters.month} onChange={(event) => event.target.value && setFilter('month', event.target.value)} className="w-48" />
                        </FormField>
                        <SearchInput value={search} onChange={setSearch} placeholder="Saring item…" />
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-5">Kode</TableHead>
                                <TableHead>Nama ALOKON</TableHead>
                                <TableHead>Kategori</TableHead>
                                <TableHead>Satuan</TableHead>
                                {columns.map((column) => (
                                    <TableHead key={column.key} className={cn('text-right', column.key === 'closing' && 'pr-5')}>
                                        {column.label}
                                    </TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {visibleRows.map((row) => (
                                <TableRow key={row.contraceptive_id}>
                                    <TableCell className="pl-5 font-mono text-xs">{row.code}</TableCell>
                                    <TableCell className="font-medium">{row.name}</TableCell>
                                    <TableCell className="text-muted-foreground">{row.category}</TableCell>
                                    <TableCell>{row.unit}</TableCell>
                                    {columns.map((column) => (
                                        <TableCell
                                            key={column.key}
                                            className={cn(
                                                'text-right tabular-nums',
                                                column.key === 'closing' && 'pr-5 font-semibold',
                                                column.key === 'adjusted' && row.adjusted < 0 && 'text-destructive',
                                                row[column.key] === 0 && column.key !== 'closing' && 'text-muted-foreground/60',
                                            )}
                                        >
                                            {formatNumber(row[column.key])}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))}
                        </TableBody>
                        <TableFooter>
                            <TableRow>
                                <TableCell colSpan={4} className="pl-5 text-right">
                                    Total
                                </TableCell>
                                {columns.map((column) => (
                                    <TableCell key={column.key} className={cn('text-right tabular-nums', column.key === 'closing' && 'pr-5')}>
                                        {formatNumber(total(column.key))}
                                    </TableCell>
                                ))}
                            </TableRow>
                        </TableFooter>
                    </Table>
                </CardContent>
            </Card>
        </AppLayout>
    );
}
