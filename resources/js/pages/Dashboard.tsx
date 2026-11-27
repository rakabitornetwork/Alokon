import { Link } from '@inertiajs/react';
import { ArrowDownToLine, ArrowUpFromLine, Boxes, Building2, Package, Truck } from 'lucide-react';

import { CategoryStock } from '@/components/dashboard/category-stock';
import { ExpiryAlerts } from '@/components/dashboard/expiry-alerts';
import { LowStockList } from '@/components/dashboard/low-stock-list';
import { MonthlyFlowChart } from '@/components/dashboard/monthly-flow-chart';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { TransactionTypeBadge } from '@/components/status-badges';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { routes } from '@/lib/routes';
import { formatDate, formatNumber } from '@/lib/utils';
import type { CategoryStock as CategoryStockRow, Contraceptive, ContraceptiveBatch, MonthlyFlow, StockTransaction } from '@/types';

interface DashboardProps {
    summary: { items: number; facilities: number; active_batches: number; distributed_this_month: number };
    stockByCategory: CategoryStockRow[];
    monthlyFlow: MonthlyFlow[];
    expiring: ContraceptiveBatch[];
    lowStock: Contraceptive[];
    recentTransactions: StockTransaction[];
}

export default function Dashboard({ summary, stockByCategory, monthlyFlow, expiring, lowStock, recentTransactions }: DashboardProps) {
    return (
        <AppLayout title="Dashboard">
            <PageHeader
                title="Dashboard Analitik"
                description="Ringkasan stok, peringatan dini kedaluwarsa, dan arus distribusi ALOKON."
                actions={
                    <>
                        <Button variant="outline" asChild>
                            <Link href={routes.stockIn.create}>
                                <ArrowDownToLine /> Stok Masuk
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link href={routes.stockOut.create}>
                                <ArrowUpFromLine /> Distribusi
                            </Link>
                        </Button>
                    </>
                }
            />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Jenis ALOKON" value={formatNumber(summary.items)} hint={`${lowStock.length} item stok menipis`} icon={Package} tone={lowStock.length > 0 ? 'warning' : 'primary'} />
                <StatCard label="Batch Aktif" value={formatNumber(summary.active_batches)} hint={`${expiring.length} batch ED ≤ 90 hari`} icon={Boxes} tone={expiring.length > 0 ? 'destructive' : 'primary'} />
                <StatCard label="Faskes Tujuan" value={formatNumber(summary.facilities)} hint="Puskesmas, klinik, BPM, gudang" icon={Building2} tone="info" />
                <StatCard label="Distribusi Bulan Ini" value={formatNumber(summary.distributed_this_month)} hint="unit keluar ke faskes" icon={Truck} tone="success" />
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
                <div className="xl:col-span-2">
                    <MonthlyFlowChart data={monthlyFlow} />
                </div>
                <CategoryStock data={stockByCategory} />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <ExpiryAlerts batches={expiring} />
                <LowStockList items={lowStock} />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Transaksi Terakhir</CardTitle>
                    <Link href={routes.transactions.index} className="text-sm font-medium text-primary hover:underline">
                        Riwayat lengkap
                    </Link>
                </CardHeader>
                <CardContent>
                    {recentTransactions.length === 0 ? (
                        <EmptyState title="Belum ada transaksi" />
                    ) : (
                        <ul className="flex flex-col divide-y">
                            {recentTransactions.map((transaction) => (
                                <li key={transaction.id}>
                                    <Link href={routes.transactions.show(transaction.id)} className="flex flex-wrap items-center justify-between gap-2 py-2.5 hover:bg-muted/40">
                                        <div className="min-w-0">
                                            <p className="font-mono text-sm font-medium">{transaction.reference_number}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {formatDate(transaction.transaction_date)} · {transaction.facility?.name ?? transaction.source ?? transaction.notes ?? '-'}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="text-sm tabular-nums">{formatNumber(transaction.total_quantity ?? 0)} unit</span>
                                            <TransactionTypeBadge type={transaction.type} label={transaction.type_label} />
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </AppLayout>
    );
}
