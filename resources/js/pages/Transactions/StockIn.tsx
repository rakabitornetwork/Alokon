import { useForm } from '@inertiajs/react';
import { ArrowDownToLine, Plus, Save, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';

import { FormField, InputError } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { errorFor } from '@/lib/form-errors';
import { routes } from '@/lib/routes';
import { formatCurrency, formatNumber, todayIso } from '@/lib/utils';
import type { ContraceptiveOption } from '@/types';

interface ReceiptLine {
    contraceptive_id: string;
    batch_number: string;
    expired_date: string;
    quantity: number | '';
    unit_price: number | '';
}

const emptyLine = (): ReceiptLine => ({ contraceptive_id: '', batch_number: '', expired_date: '', quantity: '', unit_price: '' });

export default function StockIn({ contraceptives }: { contraceptives: ContraceptiveOption[] }) {
    const form = useForm({
        transaction_date: todayIso(),
        source: 'Perwakilan BKKBN Provinsi',
        document_number: '',
        notes: '',
        items: [emptyLine()],
    });

    const updateLine = <K extends keyof ReceiptLine>(index: number, key: K, value: ReceiptLine[K]) => {
        form.setData(
            'items',
            form.data.items.map((line, lineIndex) => (lineIndex === index ? { ...line, [key]: value } : line)),
        );
    };

    const removeLine = (index: number) => form.setData('items', form.data.items.filter((_, lineIndex) => lineIndex !== index));
    const totalQuantity = form.data.items.reduce((sum, line) => sum + Number(line.quantity || 0), 0);
    const totalValue = form.data.items.reduce((sum, line) => sum + Number(line.quantity || 0) * Number(line.unit_price || 0), 0);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(routes.stockIn.store);
    };

    return (
        <AppLayout title="Stok Masuk">
            <PageHeader title="Penerimaan Stok (Stok Masuk)" description="Catat penerimaan dari BKKBN / Dinkes. Setiap baris wajib memiliki nomor batch dan tanggal kedaluwarsa." />

            <form onSubmit={submit} className="flex flex-col gap-6">
                <Card>
                    <CardHeader>
                        <div>
                            <CardTitle>Dokumen Penerimaan</CardTitle>
                            <CardDescription>Nomor referensi BPB dibuat otomatis oleh sistem.</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <FormField label="Tanggal Penerimaan" htmlFor="transaction_date" error={form.errors.transaction_date} required>
                            <Input id="transaction_date" type="date" max={todayIso()} value={form.data.transaction_date} onChange={(event) => form.setData('transaction_date', event.target.value)} />
                        </FormField>
                        <FormField label="Sumber / Supplier" htmlFor="source" error={form.errors.source} required>
                            <Input id="source" list="source-options" value={form.data.source} onChange={(event) => form.setData('source', event.target.value)} />
                            <datalist id="source-options">
                                <option value="Perwakilan BKKBN Provinsi" />
                                <option value="Dinas Kesehatan Provinsi" />
                                <option value="Dinas Kesehatan Kabupaten/Kota" />
                                <option value="Gudang Pusat" />
                            </datalist>
                        </FormField>
                        <FormField label="No. Faktur / SBBK Pengirim" htmlFor="document_number" error={form.errors.document_number} required>
                            <Input id="document_number" value={form.data.document_number} onChange={(event) => form.setData('document_number', event.target.value)} placeholder="SBBK/123/BKKBN/2026" />
                        </FormField>
                        <FormField label="Keterangan" htmlFor="notes" error={form.errors.notes} className="sm:col-span-2 lg:col-span-3">
                            <Textarea id="notes" value={form.data.notes} onChange={(event) => form.setData('notes', event.target.value)} className="min-h-16" />
                        </FormField>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div>
                            <CardTitle>Daftar Barang Diterima</CardTitle>
                            <CardDescription>Batch yang sudah ada akan ditambah stoknya (tanggal ED harus sama).</CardDescription>
                        </div>
                        <Button type="button" variant="outline" size="sm" onClick={() => form.setData('items', [...form.data.items, emptyLine()])}>
                            <Plus /> Tambah Baris
                        </Button>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                        <InputError message={form.errors.items} />
                        {form.data.items.map((line, index) => (
                            <div key={index} className="grid gap-3 rounded-lg border bg-muted/30 p-3 md:grid-cols-12">
                                <div className="md:col-span-4">
                                    <NativeSelect value={line.contraceptive_id} onChange={(event) => updateLine(index, 'contraceptive_id', event.target.value)} aria-label="ALOKON" aria-invalid={Boolean(errorFor(form.errors, `items.${index}.contraceptive_id`))}>
                                        <option value="">Pilih ALOKON…</option>
                                        {contraceptives.map((item) => (
                                            <option key={item.id} value={item.id}>
                                                {item.code} — {item.name} ({item.unit})
                                            </option>
                                        ))}
                                    </NativeSelect>
                                    <InputError message={errorFor(form.errors, `items.${index}.contraceptive_id`)} />
                                </div>
                                <div className="md:col-span-2">
                                    <Input value={line.batch_number} onChange={(event) => updateLine(index, 'batch_number', event.target.value)} placeholder="No. batch" className="font-mono" aria-label="Nomor batch" />
                                    <InputError message={errorFor(form.errors, `items.${index}.batch_number`)} />
                                </div>
                                <div className="md:col-span-2">
                                    <Input type="date" value={line.expired_date} min={form.data.transaction_date} onChange={(event) => updateLine(index, 'expired_date', event.target.value)} aria-label="Tanggal kedaluwarsa" title="Tanggal kedaluwarsa" />
                                    <InputError message={errorFor(form.errors, `items.${index}.expired_date`)} />
                                </div>
                                <div className="md:col-span-1">
                                    <Input type="number" min={1} value={line.quantity} onChange={(event) => updateLine(index, 'quantity', event.target.value === '' ? '' : Number(event.target.value))} placeholder="Jml" aria-label="Jumlah" />
                                    <InputError message={errorFor(form.errors, `items.${index}.quantity`)} />
                                </div>
                                <div className="md:col-span-2">
                                    <Input type="number" min={0} step="0.01" value={line.unit_price} onChange={(event) => updateLine(index, 'unit_price', event.target.value === '' ? '' : Number(event.target.value))} placeholder="Harga satuan" aria-label="Harga satuan" />
                                    <InputError message={errorFor(form.errors, `items.${index}.unit_price`)} />
                                </div>
                                <div className="flex justify-end md:col-span-1">
                                    <Button type="button" variant="ghost" size="icon" onClick={() => removeLine(index)} disabled={form.data.items.length === 1} aria-label="Hapus baris" className="text-destructive">
                                        <Trash2 />
                                    </Button>
                                </div>
                            </div>
                        ))}

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                            <p className="text-sm text-muted-foreground">
                                Total: <span className="font-semibold text-foreground">{formatNumber(totalQuantity)} unit</span> · Nilai {formatCurrency(totalValue)}
                            </p>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing ? <ArrowDownToLine className="animate-pulse" /> : <Save />}
                                Simpan Penerimaan
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </form>
        </AppLayout>
    );
}
