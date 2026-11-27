import { useForm, usePage } from '@inertiajs/react';
import { Building2, Pencil, Plus } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import { ConfirmDelete } from '@/components/confirm-delete';
import { EmptyState } from '@/components/empty-state';
import { FormField } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { SearchInput } from '@/components/search-input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFilters } from '@/hooks/use-filters';
import AppLayout from '@/layouts/app-layout';
import { routes } from '@/lib/routes';
import type { Facility, FacilityType, Option, Paginated } from '@/types';

interface FacilitiesProps {
    facilities: Paginated<Facility>;
    filters: { search: string; type: FacilityType | null };
    types: Option<FacilityType>[];
}

function FacilityFormDialog({ facility, types, open, onOpenChange }: { facility: Facility | null; types: Option<FacilityType>[]; open: boolean; onOpenChange: (open: boolean) => void }) {
    const form = useForm({
        code: facility?.code ?? '',
        name: facility?.name ?? '',
        type: facility?.type ?? 'puskesmas',
        address: facility?.address ?? '',
        pic_name: facility?.pic_name ?? '',
        phone: facility?.phone ?? '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => onOpenChange(false) };

        if (facility) {
            form.put(routes.facilities.show(facility.id), options);
        } else {
            form.post(routes.facilities.index, options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <form onSubmit={submit} className="flex flex-col gap-4">
                    <DialogHeader>
                        <DialogTitle>{facility ? 'Ubah Faskes' : 'Tambah Faskes'}</DialogTitle>
                        <DialogDescription>Unit penerima distribusi ALOKON.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField label="Kode Faskes" htmlFor="code" error={form.errors.code} required>
                            <Input id="code" value={form.data.code} onChange={(event) => form.setData('code', event.target.value)} className="font-mono uppercase" />
                        </FormField>
                        <FormField label="Jenis" htmlFor="type" error={form.errors.type} required>
                            <NativeSelect id="type" value={form.data.type} onChange={(event) => form.setData('type', event.target.value as FacilityType)}>
                                {types.map((type) => (
                                    <option key={type.value} value={type.value}>
                                        {type.label}
                                    </option>
                                ))}
                            </NativeSelect>
                        </FormField>
                        <FormField label="Nama Faskes" htmlFor="name" error={form.errors.name} required className="sm:col-span-2">
                            <Input id="name" value={form.data.name} onChange={(event) => form.setData('name', event.target.value)} />
                        </FormField>
                        <FormField label="Penanggung Jawab" htmlFor="pic_name" error={form.errors.pic_name}>
                            <Input id="pic_name" value={form.data.pic_name} onChange={(event) => form.setData('pic_name', event.target.value)} />
                        </FormField>
                        <FormField label="Telepon" htmlFor="phone" error={form.errors.phone}>
                            <Input id="phone" type="tel" value={form.data.phone} onChange={(event) => form.setData('phone', event.target.value)} />
                        </FormField>
                        <FormField label="Alamat" htmlFor="address" error={form.errors.address} className="sm:col-span-2">
                            <Textarea id="address" value={form.data.address} onChange={(event) => form.setData('address', event.target.value)} />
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

export default function FacilitiesIndex({ facilities, filters: initialFilters, types }: FacilitiesProps) {
    const isAdmin = usePage().props.auth.user?.role === 'admin';
    const { filters, setFilter } = useFilters(routes.facilities.index, initialFilters);
    const [dialog, setDialog] = useState<{ open: boolean; facility: Facility | null; key: number }>({ open: false, facility: null, key: 0 });

    const openDialog = (facility: Facility | null) => setDialog((current) => ({ open: true, facility, key: current.key + 1 }));

    return (
        <AppLayout title="Faskes Tujuan">
            <PageHeader
                title="Unit Tujuan / Faskes"
                description="Puskesmas, Klinik KB, Bidan Praktik Mandiri, dan gudang cabang penerima distribusi."
                actions={
                    <Button onClick={() => openDialog(null)}>
                        <Plus /> Tambah Faskes
                    </Button>
                }
            />

            <Card>
                <CardContent className="flex flex-col gap-4 px-0">
                    <div className="flex flex-wrap items-center gap-3 px-5">
                        <SearchInput value={filters.search} onChange={(value) => setFilter('search', value)} placeholder="Cari kode, nama, PJ…" />
                        <NativeSelect value={filters.type ?? ''} onChange={(event) => setFilter('type', (event.target.value || null) as FacilityType | null)} className="w-full sm:w-56" aria-label="Filter jenis">
                            <option value="">Semua jenis</option>
                            {types.map((type) => (
                                <option key={type.value} value={type.value}>
                                    {type.label}
                                </option>
                            ))}
                        </NativeSelect>
                    </div>

                    {facilities.data.length === 0 ? (
                        <EmptyState title="Faskes tidak ditemukan" icon={Building2} />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="pl-5">Kode</TableHead>
                                    <TableHead>Nama Faskes</TableHead>
                                    <TableHead>Jenis</TableHead>
                                    <TableHead>Penanggung Jawab</TableHead>
                                    <TableHead className="text-right">Distribusi</TableHead>
                                    <TableHead className="pr-5 text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {facilities.data.map((facility) => (
                                    <TableRow key={facility.id}>
                                        <TableCell className="pl-5 font-mono text-xs">{facility.code}</TableCell>
                                        <TableCell>
                                            <p className="font-medium">{facility.name}</p>
                                            <p className="max-w-xs truncate text-xs text-muted-foreground">{facility.address ?? '-'}</p>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="secondary">{facility.type_label}</Badge>
                                        </TableCell>
                                        <TableCell>
                                            <p>{facility.pic_name ?? '-'}</p>
                                            <p className="text-xs text-muted-foreground">{facility.phone ?? ''}</p>
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">{facility.transactions_count ?? 0}×</TableCell>
                                        <TableCell className="pr-5">
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="icon-sm" onClick={() => openDialog(facility)} aria-label={`Ubah ${facility.name}`}>
                                                    <Pencil />
                                                </Button>
                                                {isAdmin && <ConfirmDelete url={routes.facilities.show(facility.id)} itemName={facility.name} />}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                    <Pagination paginator={facilities} />
                </CardContent>
            </Card>

            <FacilityFormDialog key={dialog.key} facility={dialog.facility} types={types} open={dialog.open} onOpenChange={(open) => setDialog((current) => ({ ...current, open }))} />
        </AppLayout>
    );
}
