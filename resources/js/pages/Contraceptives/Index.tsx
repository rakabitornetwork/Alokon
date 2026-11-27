import { Link, useForm, usePage } from '@inertiajs/react';
import { Package, Pencil, Plus, ScrollText } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import { ConfirmDelete } from '@/components/confirm-delete';
import { EmptyState } from '@/components/empty-state';
import { FormField } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { SearchInput } from '@/components/search-input';
import { StockBadge } from '@/components/status-badges';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFilters } from '@/hooks/use-filters';
import AppLayout from '@/layouts/app-layout';
import { routes, withQuery } from '@/lib/routes';
import { formatNumber } from '@/lib/utils';
import type { CategoryOption, Contraceptive, ContraceptiveUnit, Option, Paginated } from '@/types';

interface ContraceptivesProps {
    contraceptives: Paginated<Contraceptive>;
    filters: { search: string; category_id: number | null; low_stock: boolean };
    categories: CategoryOption[];
    units: Option<ContraceptiveUnit>[];
}

interface ContraceptiveDialogProps {
    contraceptive: Contraceptive | null;
    categories: CategoryOption[];
    units: Option<ContraceptiveUnit>[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

function ContraceptiveFormDialog({ contraceptive, categories, units, open, onOpenChange }: ContraceptiveDialogProps) {
    const form = useForm({
        category_id: contraceptive?.category_id ? String(contraceptive.category_id) : '',
        code: contraceptive?.code ?? '',
        name: contraceptive?.name ?? '',
        brand: contraceptive?.brand ?? '',
        unit: contraceptive?.unit ?? 'pcs',
        min_stock: contraceptive?.min_stock ?? 0,
        description: contraceptive?.description ?? '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => onOpenChange(false) };

        if (contraceptive) {
            form.put(routes.contraceptives.show(contraceptive.id), options);
        } else {
            form.post(routes.contraceptives.index, options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <form onSubmit={submit} className="flex flex-col gap-4">
                    <DialogHeader>
                        <DialogTitle>{contraceptive ? 'Ubah Data ALOKON' : 'Tambah Data ALOKON'}</DialogTitle>
                        <DialogDescription>Stok dicatat per batch melalui transaksi penerimaan, bukan di sini.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField label="Kode SKU / Obat" htmlFor="code" error={form.errors.code} required>
                            <Input id="code" value={form.data.code} onChange={(event) => form.setData('code', event.target.value)} className="font-mono uppercase" aria-invalid={Boolean(form.errors.code)} />
                        </FormField>
                        <FormField label="Kategori" htmlFor="category_id" error={form.errors.category_id} required>
                            <NativeSelect id="category_id" value={form.data.category_id} onChange={(event) => form.setData('category_id', event.target.value)} aria-invalid={Boolean(form.errors.category_id)}>
                                <option value="">Pilih kategori…</option>
                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.name}
                                    </option>
                                ))}
                            </NativeSelect>
                        </FormField>
                        <FormField label="Nama ALOKON" htmlFor="name" error={form.errors.name} required className="sm:col-span-2">
                            <Input id="name" value={form.data.name} onChange={(event) => form.setData('name', event.target.value)} aria-invalid={Boolean(form.errors.name)} />
                        </FormField>
                        <FormField label="Merek / Pabrikan" htmlFor="brand" error={form.errors.brand}>
                            <Input id="brand" value={form.data.brand} onChange={(event) => form.setData('brand', event.target.value)} />
                        </FormField>
                        <div className="grid grid-cols-2 gap-4">
                            <FormField label="Satuan" htmlFor="unit" error={form.errors.unit} required>
                                <NativeSelect id="unit" value={form.data.unit} onChange={(event) => form.setData('unit', event.target.value as ContraceptiveUnit)}>
                                    {units.map((unit) => (
                                        <option key={unit.value} value={unit.value}>
                                            {unit.label}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </FormField>
                            <FormField label="Stok Minimum" htmlFor="min_stock" error={form.errors.min_stock} required>
                                <Input id="min_stock" type="number" min={0} value={form.data.min_stock} onChange={(event) => form.setData('min_stock', Number(event.target.value))} />
                            </FormField>
                        </div>
                        <FormField label="Keterangan" htmlFor="description" error={form.errors.description} className="sm:col-span-2">
                            <Textarea id="description" value={form.data.description} onChange={(event) => form.setData('description', event.target.value)} />
                        </FormField>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Simpan
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function ContraceptivesIndex({ contraceptives, filters: initialFilters, categories, units }: ContraceptivesProps) {
    const isAdmin = usePage().props.auth.user?.role === 'admin';
    const { filters, setFilter } = useFilters(routes.contraceptives.index, initialFilters);
    const [dialog, setDialog] = useState<{ open: boolean; contraceptive: Contraceptive | null; key: number }>({ open: false, contraceptive: null, key: 0 });

    const openDialog = (contraceptive: Contraceptive | null) => setDialog((current) => ({ open: true, contraceptive, key: current.key + 1 }));

    return (
        <AppLayout title="Data ALOKON">
            <PageHeader
                title="Data ALOKON"
                description="Daftar item alat dan obat kontrasepsi beserta stok layak pakai."
                actions={
                    <Button onClick={() => openDialog(null)}>
                        <Plus /> Tambah ALOKON
                    </Button>
                }
            />

            <Card>
                <CardContent className="flex flex-col gap-4 px-0">
                    <div className="flex flex-wrap items-center gap-3 px-5">
                        <SearchInput value={filters.search} onChange={(value) => setFilter('search', value)} placeholder="Cari kode, nama, merek…" />
                        <NativeSelect
                            value={filters.category_id ?? ''}
                            onChange={(event) => setFilter('category_id', event.target.value ? Number(event.target.value) : null)}
                            className="w-full sm:w-52"
                            aria-label="Filter kategori"
                        >
                            <option value="">Semua kategori</option>
                            {categories.map((category) => (
                                <option key={category.id} value={category.id}>
                                    {category.name}
                                </option>
                            ))}
                        </NativeSelect>
                        <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={filters.low_stock} onChange={(event) => setFilter('low_stock', event.target.checked)} className="size-4 accent-primary" />
                            Hanya stok menipis
                        </label>
                    </div>

                    {contraceptives.data.length === 0 ? (
                        <EmptyState title="Data tidak ditemukan" description="Ubah kata kunci atau filter pencarian." icon={Package} />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="pl-5">Kode</TableHead>
                                    <TableHead>Nama ALOKON</TableHead>
                                    <TableHead>Kategori</TableHead>
                                    <TableHead>Satuan</TableHead>
                                    <TableHead className="text-right">Stok Layak</TableHead>
                                    <TableHead className="text-right">Min.</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="pr-5 text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {contraceptives.data.map((item) => (
                                    <TableRow key={item.id}>
                                        <TableCell className="pl-5 font-mono text-xs">{item.code}</TableCell>
                                        <TableCell>
                                            <p className="font-medium">{item.name}</p>
                                            <p className="text-xs text-muted-foreground">{item.brand ?? '-'}</p>
                                        </TableCell>
                                        <TableCell>{item.category?.name}</TableCell>
                                        <TableCell>{item.unit_label}</TableCell>
                                        <TableCell className="text-right font-semibold tabular-nums">
                                            {formatNumber(item.usable_stock ?? 0)}
                                            {(item.total_stock ?? 0) > (item.usable_stock ?? 0) && (
                                                <p className="text-[11px] font-normal text-destructive">+{formatNumber((item.total_stock ?? 0) - (item.usable_stock ?? 0))} ED</p>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right text-muted-foreground tabular-nums">{formatNumber(item.min_stock)}</TableCell>
                                        <TableCell>
                                            <StockBadge stock={item.usable_stock ?? 0} minStock={item.min_stock} />
                                        </TableCell>
                                        <TableCell className="pr-5">
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="icon-sm" asChild aria-label={`Kartu stok ${item.name}`}>
                                                    <Link href={withQuery(routes.reports.stockCard, { contraceptive_id: item.id })}>
                                                        <ScrollText />
                                                    </Link>
                                                </Button>
                                                <Button variant="ghost" size="icon-sm" onClick={() => openDialog(item)} aria-label={`Ubah ${item.name}`}>
                                                    <Pencil />
                                                </Button>
                                                {isAdmin && <ConfirmDelete url={routes.contraceptives.show(item.id)} itemName={item.name} />}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                    <Pagination paginator={contraceptives} />
                </CardContent>
            </Card>

            <ContraceptiveFormDialog
                key={dialog.key}
                contraceptive={dialog.contraceptive}
                categories={categories}
                units={units}
                open={dialog.open}
                onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
            />
        </AppLayout>
    );
}
