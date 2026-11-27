import { Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';

import { PageHeader } from '@/components/page-header';
import { ExpiryBadge, TransactionTypeBadge } from '@/components/status-badges';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { routes } from '@/lib/routes';
import { cn, formatDate, formatNumber } from '@/lib/utils';
import type { StockTransaction } from '@/types';

const documentLabels: Record<StockTransaction['type'], string> = {
    in: 'Cetak Bukti Penerimaan',
    out: 'Cetak SBBK',
    adjustment: 'Cetak BA Opname',
    expired: 'Cetak BA Pemusnahan',
};

function Detail({ label, value }: { label: string; value: string | null | undefined }) {
    return (
        <div>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 text-sm font-medium">{value || '-'}</dd>
        </div>
    );
}

export default function TransactionShow({ transaction }: { transaction: StockTransaction }) {
    const items = transaction.items ?? [];
    const total = items.reduce((sum, item) => sum + item.quantity, 0);
    const isAdjustment = transaction.type === 'adjustment';

    return (
        <AppLayout title={transaction.reference_number}>
            <PageHeader
                title={transaction.reference_number}
                description={transaction.type_label}
                actions={
                    <>
                        <Button variant="outline" asChild>
                            <Link href={routes.transactions.index}>
                                <ArrowLeft /> Kembali
                            </Link>
                        </Button>
                        <Button asChild>
                            <a href={routes.transactions.document(transaction.id)} target="_blank" rel="noreferrer">
                                <Printer /> {documentLabels[transaction.type]}
                            </a>
                        </Button>
                    </>
                }
            />

            <Card>
                <CardHeader>
                    <CardTitle>Informasi Transaksi</CardTitle>
                    <TransactionTypeBadge type={transaction.type} label={transaction.type_label} />
                </CardHeader>
                <CardContent>
                    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <Detail label="Tanggal" value={formatDate(transaction.transaction_date)} />
                        <Detail label="No. Dokumen Eksternal" value={transaction.document_number} />
                        {transaction.facility ? <Detail label="Faskes Tujuan" value={`${transaction.facility.name} (${transaction.facility.code})`} /> : <Detail label="Sumber" value={transaction.source} />}
                        <Detail label="Petugas" value={transaction.user?.name} />
                        <div className="sm:col-span-2 lg:col-span-4">
                            <Detail label="Keterangan" value={transaction.notes} />
                        </div>
                    </dl>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Rincian Batch</CardTitle>
                </CardHeader>
                <CardContent className="px-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-5">ALOKON</TableHead>
                                <TableHead>No. Batch</TableHead>
                                <TableHead>Kedaluwarsa</TableHead>
                                <TableHead className="text-right">{isAdjustment ? 'Selisih' : 'Jumlah'}</TableHead>
                                <TableHead className="pr-5">Catatan</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {items.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="pl-5">
                                        <p className="font-medium">{item.batch?.contraceptive?.name}</p>
                                        <p className="text-xs text-muted-foreground">{item.batch?.contraceptive?.code}</p>
                                    </TableCell>
                                    <TableCell className="font-mono text-xs">{item.batch?.batch_number}</TableCell>
                                    <TableCell>
                                        <div className="flex flex-col gap-1">
                                            {formatDate(item.batch?.expired_date)}
                                            {item.batch && <ExpiryBadge days={item.batch.days_to_expiry} />}
                                        </div>
                                    </TableCell>
                                    <TableCell className={cn('text-right font-semibold tabular-nums', isAdjustment && (item.quantity < 0 ? 'text-destructive' : 'text-success'))}>
                                        {isAdjustment && item.quantity > 0 ? '+' : ''}
                                        {formatNumber(item.quantity)} <span className="text-xs font-normal text-muted-foreground">{item.batch?.contraceptive?.unit_label}</span>
                                    </TableCell>
                                    <TableCell className="pr-5 text-muted-foreground">{item.notes ?? '-'}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                        <TableFooter>
                            <TableRow>
                                <TableCell colSpan={3} className="pl-5 text-right">
                                    Total
                                </TableCell>
                                <TableCell className="text-right tabular-nums">{formatNumber(total)}</TableCell>
                                <TableCell />
                            </TableRow>
                        </TableFooter>
                    </Table>
                </CardContent>
            </Card>
        </AppLayout>
    );
}
