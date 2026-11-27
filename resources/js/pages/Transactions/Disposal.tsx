import { useForm } from '@inertiajs/react';
import { Flame, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { FormField, InputError } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { ExpiryBadge } from '@/components/status-badges';
import { BatchPicker } from '@/components/transactions/batch-picker';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { lineErrors } from '@/lib/form-errors';
import { routes } from '@/lib/routes';
import { formatDate, formatNumber, todayIso } from '@/lib/utils';
import type { ContraceptiveBatch } from '@/types';

interface DisposalLine {
    contraceptive_batch_id: number;
    quantity: number | '';
    notes: string;
}

export default function Disposal() {
    const [batches, setBatches] = useState<Record<number, ContraceptiveBatch>>({});
    const [expiredOnly, setExpiredOnly] = useState(true);
    const form = useForm({
        transaction_date: todayIso(),
        document_number: '',
        notes: 'Pemusnahan ALOKON kedaluwarsa.',
        items: [] as DisposalLine[],
    });

    const addBatch = (batch: ContraceptiveBatch) => {
        setBatches((current) => ({ ...current, [batch.id]: batch }));
        form.setData('items', [...form.data.items, { contraceptive_batch_id: batch.id, quantity: batch.current_qty, notes: batch.days_to_expiry < 0 ? 'Kedaluwarsa' : 'Rusak' }]);
    };

    const updateLine = <K extends keyof DisposalLine>(index: number, key: K, value: DisposalLine[K]) => {
        form.setData(
            'items',
            form.data.items.map((line, lineIndex) => (lineIndex === index ? { ...line, [key]: value } : line)),
        );
    };

    const totalQuantity = form.data.items.reduce((sum, line) => sum + Number(line.quantity || 0), 0);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(routes.disposals.store);
    };

    return (
        <AppLayout title="Pemusnahan">
            <PageHeader title="Pemusnahan Barang Rusak / Kedaluwarsa" description="Keluarkan stok rusak atau kedaluwarsa dari inventori dengan Berita Acara Pemusnahan (BAP)." />

            <form onSubmit={submit} className="grid gap-6 xl:grid-cols-5">
                <div className="flex flex-col gap-6 xl:col-span-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Berita Acara Pemusnahan</CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-4">
                            <FormField label="Tanggal Pemusnahan" htmlFor="transaction_date" error={form.errors.transaction_date} required>
                                <Input id="transaction_date" type="date" max={todayIso()} value={form.data.transaction_date} onChange={(event) => form.setData('transaction_date', event.target.value)} />
                            </FormField>
                            <FormField label="Nomor BAP" htmlFor="document_number" error={form.errors.document_number} required>
                                <Input id="document_number" value={form.data.document_number} onChange={(event) => form.setData('document_number', event.target.value)} placeholder="BAP/001/GUDANG/2026" />
                            </FormField>
                            <FormField label="Alasan / Keterangan" htmlFor="notes" error={form.errors.notes} required>
                                <Textarea id="notes" value={form.data.notes} onChange={(event) => form.setData('notes', event.target.value)} />
                            </FormField>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <div>
                                <CardTitle>Pilih Batch</CardTitle>
                                <CardDescription>Default menampilkan batch yang sudah kedaluwarsa.</CardDescription>
                            </div>
                            <label className="flex items-center gap-2 text-sm">
                                <input type="checkbox" checked={expiredOnly} onChange={(event) => setExpiredOnly(event.target.checked)} className="size-4 accent-primary" />
                                Hanya ED
                            </label>
                        </CardHeader>
                        <CardContent>
                            <BatchPicker selectedIds={form.data.items.map((line) => line.contraceptive_batch_id)} onSelect={addBatch} expiredOnly={expiredOnly} />
                        </CardContent>
                    </Card>
                </div>

                <Card className="xl:col-span-3">
                    <CardHeader>
                        <div>
                            <CardTitle>Daftar Barang Dimusnahkan</CardTitle>
                            <CardDescription>Jumlah tidak boleh melebihi sisa stok batch.</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4 px-0">
                        <div className="px-5">
                            <InputError message={form.errors.items} />
                        </div>
                        {form.data.items.length === 0 ? (
                            <EmptyState title="Belum ada batch" description="Tambahkan batch rusak atau kedaluwarsa." icon={Flame} />
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="pl-5">Batch</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Sisa</TableHead>
                                        <TableHead className="w-28">Dimusnahkan</TableHead>
                                        <TableHead>Catatan</TableHead>
                                        <TableHead className="pr-5" />
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {form.data.items.map((line, index) => {
                                        const batch = batches[line.contraceptive_batch_id];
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
                                                <TableCell>{batch && <ExpiryBadge days={batch.days_to_expiry} />}</TableCell>
                                                <TableCell className="text-right tabular-nums">{formatNumber(batch?.current_qty ?? 0)}</TableCell>
                                                <TableCell>
                                                    <Input type="number" min={1} max={batch?.current_qty} value={line.quantity} onChange={(event) => updateLine(index, 'quantity', event.target.value === '' ? '' : Number(event.target.value))} aria-label="Jumlah dimusnahkan" />
                                                </TableCell>
                                                <TableCell>
                                                    <Input value={line.notes} onChange={(event) => updateLine(index, 'notes', event.target.value)} aria-label="Catatan" />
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
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 pt-4">
                            <p className="text-sm text-muted-foreground">
                                Total dimusnahkan: <span className="font-semibold text-foreground">{formatNumber(totalQuantity)} unit</span>
                            </p>
                            <Button type="submit" variant="destructive" disabled={form.processing || form.data.items.length === 0}>
                                <Flame /> Simpan Pemusnahan
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </form>
        </AppLayout>
    );
}
