import { useForm } from '@inertiajs/react';
import { Plus, Send, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';

import { FormField, InputError } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { FefoPreview } from '@/components/transactions/fefo-preview';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { errorFor } from '@/lib/form-errors';
import { routes } from '@/lib/routes';
import { formatNumber, todayIso } from '@/lib/utils';
import type { ContraceptiveOption, FacilityOption } from '@/types';

interface DistributionLine {
    contraceptive_id: string;
    quantity: number | '';
}

interface StockOutProps {
    contraceptives: ContraceptiveOption[];
    facilities: FacilityOption[];
}

export default function StockOut({ contraceptives, facilities }: StockOutProps) {
    const form = useForm({
        facility_id: '',
        transaction_date: todayIso(),
        document_number: '',
        notes: '',
        items: [{ contraceptive_id: '', quantity: '' }] as DistributionLine[],
    });

    const updateLine = <K extends keyof DistributionLine>(index: number, key: K, value: DistributionLine[K]) => {
        form.setData(
            'items',
            form.data.items.map((line, lineIndex) => (lineIndex === index ? { ...line, [key]: value } : line)),
        );
    };

    const stockFor = (id: string) => contraceptives.find((item) => String(item.id) === id);
    const totalQuantity = form.data.items.reduce((sum, line) => sum + Number(line.quantity || 0), 0);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(routes.stockOut.store);
    };

    return (
        <AppLayout title="Distribusi Faskes">
            <PageHeader title="Distribusi ke Faskes (Stok Keluar)" description="Batch dipilih otomatis dengan metode FEFO — First Expired, First Out. Batch kedaluwarsa tidak akan didistribusikan." />

            <form onSubmit={submit} className="flex flex-col gap-6">
                <Card>
                    <CardHeader>
                        <div>
                            <CardTitle>Tujuan Distribusi</CardTitle>
                            <CardDescription>Nomor SBBK dibuat otomatis dan dapat dicetak setelah disimpan.</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <FormField label="Faskes Tujuan" htmlFor="facility_id" error={form.errors.facility_id} required>
                            <NativeSelect id="facility_id" value={form.data.facility_id} onChange={(event) => form.setData('facility_id', event.target.value)} aria-invalid={Boolean(form.errors.facility_id)}>
                                <option value="">Pilih faskes…</option>
                                {facilities.map((facility) => (
                                    <option key={facility.id} value={facility.id}>
                                        {facility.code} — {facility.name}
                                    </option>
                                ))}
                            </NativeSelect>
                        </FormField>
                        <FormField label="Tanggal Distribusi" htmlFor="transaction_date" error={form.errors.transaction_date} required>
                            <Input id="transaction_date" type="date" max={todayIso()} value={form.data.transaction_date} onChange={(event) => form.setData('transaction_date', event.target.value)} />
                        </FormField>
                        <FormField label="No. Permintaan (LPLPO/F-II KB)" htmlFor="document_number" error={form.errors.document_number}>
                            <Input id="document_number" value={form.data.document_number} onChange={(event) => form.setData('document_number', event.target.value)} />
                        </FormField>
                        <FormField label="Keterangan" htmlFor="notes" error={form.errors.notes} className="sm:col-span-2 lg:col-span-3">
                            <Textarea id="notes" value={form.data.notes} onChange={(event) => form.setData('notes', event.target.value)} className="min-h-16" />
                        </FormField>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div>
                            <CardTitle>Barang Didistribusikan</CardTitle>
                            <CardDescription>Masukkan jumlah per item; sistem memotong batch dengan ED terdekat lebih dulu.</CardDescription>
                        </div>
                        <Button type="button" variant="outline" size="sm" onClick={() => form.setData('items', [...form.data.items, { contraceptive_id: '', quantity: '' }])}>
                            <Plus /> Tambah Baris
                        </Button>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                        <InputError message={form.errors.items} />
                        {form.data.items.map((line, index) => {
                            const option = stockFor(line.contraceptive_id);

                            return (
                                <div key={index} className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-3">
                                    <div className="grid gap-3 md:grid-cols-12">
                                        <div className="md:col-span-7">
                                            <NativeSelect value={line.contraceptive_id} onChange={(event) => updateLine(index, 'contraceptive_id', event.target.value)} aria-label="ALOKON">
                                                <option value="">Pilih ALOKON…</option>
                                                {contraceptives.map((item) => (
                                                    <option key={item.id} value={item.id} disabled={item.usable_stock === 0}>
                                                        {item.code} — {item.name} (stok {formatNumber(item.usable_stock)} {item.unit})
                                                    </option>
                                                ))}
                                            </NativeSelect>
                                            <InputError message={errorFor(form.errors, `items.${index}.contraceptive_id`)} />
                                        </div>
                                        <div className="md:col-span-4">
                                            <div className="flex items-center gap-2">
                                                <Input
                                                    type="number"
                                                    min={1}
                                                    max={option?.usable_stock}
                                                    value={line.quantity}
                                                    onChange={(event) => updateLine(index, 'quantity', event.target.value === '' ? '' : Number(event.target.value))}
                                                    placeholder="Jumlah"
                                                    aria-label="Jumlah"
                                                />
                                                <span className="w-12 text-xs text-muted-foreground">{option?.unit}</span>
                                            </div>
                                            <InputError message={errorFor(form.errors, `items.${index}.quantity`)} />
                                        </div>
                                        <div className="flex justify-end md:col-span-1">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => form.setData('items', form.data.items.filter((_, lineIndex) => lineIndex !== index))}
                                                disabled={form.data.items.length === 1}
                                                aria-label="Hapus baris"
                                                className="text-destructive"
                                            >
                                                <Trash2 />
                                            </Button>
                                        </div>
                                    </div>
                                    <FefoPreview contraceptiveId={line.contraceptive_id} quantity={Number(line.quantity || 0)} />
                                </div>
                            );
                        })}

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                            <p className="text-sm text-muted-foreground">
                                Total distribusi: <span className="font-semibold text-foreground">{formatNumber(totalQuantity)} unit</span>
                            </p>
                            <Button type="submit" disabled={form.processing}>
                                <Send /> Simpan &amp; Buat SBBK
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </form>
        </AppLayout>
    );
}
