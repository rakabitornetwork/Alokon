import { BarChart3, Table2 } from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, type TooltipContentProps, XAxis, YAxis } from 'recharts';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatNumber } from '@/lib/utils';
import type { MonthlyFlow } from '@/types';

const series = [
    { key: 'in', label: 'Masuk', color: 'var(--series-1)' },
    { key: 'out', label: 'Keluar (distribusi)', color: 'var(--series-2)' },
] as const;

function FlowTooltip({ active, payload, label }: TooltipContentProps) {
    if (!active || !payload?.length) {
        return null;
    }

    return (
        <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
            <p className="mb-1 font-semibold">{label}</p>
            {payload.map((entry) => (
                <p key={String(entry.dataKey)} className="flex items-center gap-2">
                    <span className="size-2.5 rounded-sm" style={{ background: entry.color }} />
                    <span className="text-muted-foreground">{entry.name}</span>
                    <span className="ml-auto font-medium tabular-nums">{formatNumber(Number(entry.value))}</span>
                </p>
            ))}
        </div>
    );
}

export function MonthlyFlowChart({ data }: { data: MonthlyFlow[] }) {
    const [view, setView] = useState<'chart' | 'table'>('chart');

    return (
        <Card>
            <CardHeader>
                <div>
                    <CardTitle>Distribusi Masuk–Keluar Bulanan</CardTitle>
                    <CardDescription>Total unit ALOKON 12 bulan terakhir</CardDescription>
                </div>
                <div className="flex rounded-md border p-0.5">
                    <Button size="sm" variant={view === 'chart' ? 'secondary' : 'ghost'} onClick={() => setView('chart')} aria-pressed={view === 'chart'}>
                        <BarChart3 /> Grafik
                    </Button>
                    <Button size="sm" variant={view === 'table' ? 'secondary' : 'ghost'} onClick={() => setView('table')} aria-pressed={view === 'table'}>
                        <Table2 /> Tabel
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                {view === 'chart' ? (
                    <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={data} barGap={2} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                                <CartesianGrid vertical={false} stroke="var(--border)" />
                                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                                <YAxis
                                    tickLine={false}
                                    axisLine={false}
                                    width={56}
                                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                                    tickFormatter={(value: number) => formatNumber(value)}
                                />
                                <Tooltip content={FlowTooltip} cursor={{ fill: 'var(--muted)', opacity: 0.6 }} />
                                <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12, color: 'var(--foreground)' }} />
                                {series.map((item) => (
                                    <Bar key={item.key} dataKey={item.key} name={item.label} fill={item.color} radius={[4, 4, 0, 0]} maxBarSize={22} />
                                ))}
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Bulan</TableHead>
                                <TableHead className="text-right">Masuk</TableHead>
                                <TableHead className="text-right">Keluar</TableHead>
                                <TableHead className="text-right">Rusak/ED</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data.map((row) => (
                                <TableRow key={row.month}>
                                    <TableCell>{row.label}</TableCell>
                                    <TableCell className="text-right tabular-nums">{formatNumber(row.in)}</TableCell>
                                    <TableCell className="text-right tabular-nums">{formatNumber(row.out)}</TableCell>
                                    <TableCell className="text-right tabular-nums">{formatNumber(row.disposed)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
}
