import { useForm, usePage } from '@inertiajs/react';
import { Pencil, Plus, Tags } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import { ConfirmDelete } from '@/components/confirm-delete';
import { EmptyState } from '@/components/empty-state';
import { FormField } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { SearchInput } from '@/components/search-input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFilters } from '@/hooks/use-filters';
import AppLayout from '@/layouts/app-layout';
import { routes } from '@/lib/routes';
import type { Category, Paginated } from '@/types';

interface CategoriesProps {
    categories: Paginated<Category>;
    filters: { search: string };
}

function CategoryFormDialog({ category, open, onOpenChange }: { category: Category | null; open: boolean; onOpenChange: (open: boolean) => void }) {
    const form = useForm({
        name: category?.name ?? '',
        description: category?.description ?? '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => onOpenChange(false) };

        if (category) {
            form.put(routes.categories.show(category.id), options);
        } else {
            form.post(routes.categories.index, options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <form onSubmit={submit} className="flex flex-col gap-4">
                    <DialogHeader>
                        <DialogTitle>{category ? 'Ubah Kategori' : 'Tambah Kategori'}</DialogTitle>
                        <DialogDescription>Kelompok jenis ALOKON, misalnya Pil, Suntik 3 Bulan, atau Implan.</DialogDescription>
                    </DialogHeader>
                    <FormField label="Nama Kategori" htmlFor="name" error={form.errors.name} required>
                        <Input id="name" value={form.data.name} onChange={(event) => form.setData('name', event.target.value)} aria-invalid={Boolean(form.errors.name)} />
                    </FormField>
                    <FormField label="Deskripsi" htmlFor="description" error={form.errors.description}>
                        <Textarea id="description" value={form.data.description} onChange={(event) => form.setData('description', event.target.value)} />
                    </FormField>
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

export default function CategoriesIndex({ categories, filters: initialFilters }: CategoriesProps) {
    const isAdmin = usePage().props.auth.user?.role === 'admin';
    const { filters, setFilter } = useFilters(routes.categories.index, initialFilters);
    const [dialog, setDialog] = useState<{ open: boolean; category: Category | null; key: number }>({ open: false, category: null, key: 0 });

    const openDialog = (category: Category | null) => setDialog((current) => ({ open: true, category, key: current.key + 1 }));

    return (
        <AppLayout title="Kategori ALOKON">
            <PageHeader
                title="Kategori ALOKON"
                description="Pengelompokan jenis alat dan obat kontrasepsi."
                actions={
                    <Button onClick={() => openDialog(null)}>
                        <Plus /> Tambah Kategori
                    </Button>
                }
            />

            <Card>
                <CardContent className="flex flex-col gap-4 px-0">
                    <div className="px-5">
                        <SearchInput value={filters.search} onChange={(value) => setFilter('search', value)} placeholder="Cari kategori…" />
                    </div>
                    {categories.data.length === 0 ? (
                        <EmptyState title="Belum ada kategori" icon={Tags} />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="pl-5">Nama</TableHead>
                                    <TableHead>Deskripsi</TableHead>
                                    <TableHead className="text-right">Jumlah Item</TableHead>
                                    <TableHead className="pr-5 text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {categories.data.map((category) => (
                                    <TableRow key={category.id}>
                                        <TableCell className="pl-5 font-medium">{category.name}</TableCell>
                                        <TableCell className="max-w-md text-muted-foreground">{category.description ?? '-'}</TableCell>
                                        <TableCell className="text-right tabular-nums">{category.contraceptives_count ?? 0}</TableCell>
                                        <TableCell className="pr-5">
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="icon-sm" onClick={() => openDialog(category)} aria-label={`Ubah ${category.name}`}>
                                                    <Pencil />
                                                </Button>
                                                {isAdmin && <ConfirmDelete url={routes.categories.show(category.id)} itemName={category.name} />}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                    <Pagination paginator={categories} />
                </CardContent>
            </Card>

            <CategoryFormDialog key={dialog.key} category={dialog.category} open={dialog.open} onOpenChange={(open) => setDialog((current) => ({ ...current, open }))} />
        </AppLayout>
    );
}
