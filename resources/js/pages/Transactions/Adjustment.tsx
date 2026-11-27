import { useForm } from '@inertiajs/react';
import { ClipboardCheck, Save, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { FormField, InputError } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { BatchPicker } from '@/components/transactions/batch-picker';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { lineErrors } from '@/lib/form-errors';
import { routes } from '@/lib/routes';
import { cn, formatDate, formatNumber, todayIso } from '@/lib/utils';
import type { ContraceptiveBatch } from '@/types';

interface OpnameLine {
    contraceptive_batch_id: number;
    physical_qty: number | '';
    notes: string;
}

export default function Adjustment() {
    const [batches, setBatches] = useState<Record<number, ContraceptiveBatch>>({});
    const form = useForm({
        transaction_date: todayIso(),
        notes: 'Stock opname periodik.',
        items: [] as OpnameLine[],
    });

    const addBatch = (batch: ContraceptiveBatch) => {
        setBatches((current) => ({ ...current, [batch.id]: batch }));
        form.setData('items', [...form.data.items, { contraceptive_batch_id: batch.id, physical_qty: batch.current_qty, notes: '' }]);
    };

    const updateLine = <K extends keyof OpnameLine>(index: number, key: K, value: OpnameLine[K]) => {
        form.setData(
            'items',
            form.data.items.map((line, lineIndex) => (lineIndex === index ? { ...line, [key]: value } : line)),
        );
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(routes.adjustments.store);
    };

    return (
        <AppLayout title="Stock Opname">
            <PageHeader title="Stock Opname & Penyesuaian" description="Hitung stok fisik per batch. Sistem mencatat selisih terhadap stok tercatat sebagai penyesuaian." />

            <form onSubmit={submit} className="grid gap-6 xl:grid-cols-5">
                <div className="flex flex-col gap-6 xl:col-span-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Data Opname</CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-4">
                            <FormField label="Tanggal Opname" htmlFor="transaction_date" error={form.errors.transaction_date} required>
                                <Input id="transaction_date" type="date" max={todayIso()} value={form.data.transaction_date} onChange={(event) => form.setData('transaction_date', event.target.value)} />
                            </FormField>
                            <FormField label="Keterangan / Dasar Opname" htmlFor="notes" error={form.errors.notes} required>
                                <Textarea id="notes" value={form.data.notes} onChange={(event) => form.setData('notes', event.target.value)} />
                            </FormField>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <div>
                                <CardTitle>Pilih Batch</CardTitle>
                                <CardDescription>Cari batch yang akan dihitung ulang.</CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <BatchPicker selectedIds={form.data.items.map((line) => line.contraceptive_batch_id)} onSelect={addBatch} />
                        </CardContent>
                    </Card>
                </div>

                <Card className="xl:col-span-3">
                    <CardHeader>
                        <div>
                            <CardTitle>Lembar Opname</CardTitle>
                            <CardDescription>Isi jumlah stok fisik hasil penghitungan.</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4 px-0">
                        <div className="px-5">
                            <InputError message={form.errors.items} />
                        </div>
                        {form.data.items.length === 0 ? (
                            <EmptyState title="Belum ada batch" description="Tambahkan batch dari panel pencarian." icon={ClipboardCheck} />
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="pl-5">Batch</TableHead>
                                        <TableHead className="text-right">Sistem</TableHead>
                                        <TableHead className="w-28">Fisik</TableHead>
                                        <TableHead className="text-right">Selisih</TableHead>
                                        <TableHead>Catatan</TableHead>
                                        <TableHead className="pr-5" />
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {form.data.items.map((line, index) => {
                                        const batch = batches[line.contraceptive_batch_id];
                                        const difference = line.physical_qty === '' || !batch ? 0 : line.physical_qty - batch.current_qty;
                                        const errors = lineErrors(form.errors, index);

                                        return (
                                            <TableRow key={line.contraceptive_batch_id}>
                                                <TableCell className="pl-5">
                                                    <p className="font-medium">{batch?.contraceptive?.name}</p>
                                                    <p className="text-xs text-muted-foreground">
                                                        <span className="font-mono">{batch?.batch_number}</span> · ED {formatDate(batch?.expired_date)}
                                                    </p>
                                                    {errors.map((message) => (
                                                        <p key={message} className="text-xs text-destructive">
                                                            {message}
                                                        </p>
                                                    ))}
                                                </TableCell>
                                                <TableCell className="text-right tabular-nums">{formatNumber(batch?.current_qty ?? 0)}</TableCell>
                                                <TableCell>
                                                    <Input type="number" min={0} value={line.physical_qty} onChange={(event) => updateLine(index, 'physical_qty', event.target.value === '' ? '' : Number(event.target.value))} aria-label="Stok fisik" />
                                                </TableCell>
                                                <TableCell className={cn('text-right font-semibold tabular-nums', difference < 0 && 'text-destructive', difference > 0 && 'text-success')}>
                                                    {difference > 0 ? '+' : ''}
                                                    {formatNumber(difference)}
                                                </TableCell>
                                                <TableCell>
                                                    <Input value={line.notes} onChange={(event) => updateLine(index, 'notes', event.target.value)} placeholder="Alasan selisih" aria-label="Catatan" />
                                                </TableCell>
                                                <TableCell className="pr-5">
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon-sm"
                                                        className="text-destructive"
                                                        onClick={() => form.setData('items', form.data.items.filter((_, lineIndex) => lineIndex !== index))}
                                                        aria-label="Hapus"
                                                    >
                                                        <Trash2 />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        )}
                        <div className="flex justify-end border-t px-5 pt-4">
                            <Button type="submit" disabled={form.processing || form.data.items.length === 0}>
                                <Save /> Simpan Opname
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </form>
        </AppLayout>
    );
}
