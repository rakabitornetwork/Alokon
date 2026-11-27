import { useForm, usePage } from '@inertiajs/react';
import { Pencil, Plus, Users } from 'lucide-react';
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
import { Input, NativeSelect } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFilters } from '@/hooks/use-filters';
import AppLayout from '@/layouts/app-layout';
import { routes } from '@/lib/routes';
import type { Option, Paginated, User, UserRole } from '@/types';

interface UsersProps {
    users: Paginated<User>;
    filters: { search: string };
    roles: Option<UserRole>[];
}

function UserFormDialog({ user, roles, open, onOpenChange }: { user: User | null; roles: Option<UserRole>[]; open: boolean; onOpenChange: (open: boolean) => void }) {
    const form = useForm({
        name: user?.name ?? '',
        email: user?.email ?? '',
        role: user?.role ?? 'staff',
        password: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => onOpenChange(false) };

        if (user) {
            form.put(routes.users.show(user.id), options);
        } else {
            form.post(routes.users.index, options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <form onSubmit={submit} className="flex flex-col gap-4">
                    <DialogHeader>
                        <DialogTitle>{user ? 'Ubah Pengguna' : 'Tambah Pengguna'}</DialogTitle>
                        <DialogDescription>Administrator dapat menghapus master data dan mengelola pengguna.</DialogDescription>
                    </DialogHeader>
                    <FormField label="Nama" htmlFor="name" error={form.errors.name} required>
                        <Input id="name" value={form.data.name} onChange={(event) => form.setData('name', event.target.value)} />
                    </FormField>
                    <FormField label="Email" htmlFor="email" error={form.errors.email} required>
                        <Input id="email" type="email" value={form.data.email} onChange={(event) => form.setData('email', event.target.value)} />
                    </FormField>
                    <FormField label="Peran" htmlFor="role" error={form.errors.role} required>
                        <NativeSelect id="role" value={form.data.role} onChange={(event) => form.setData('role', event.target.value as UserRole)}>
                            {roles.map((role) => (
                                <option key={role.value} value={role.value}>
                                    {role.label}
                                </option>
                            ))}
                        </NativeSelect>
                    </FormField>
                    <FormField label="Kata Sandi" htmlFor="password" error={form.errors.password} required={!user} hint={user ? 'Kosongkan jika tidak ingin mengubah.' : 'Minimal 8 karakter.'}>
                        <Input id="password" type="password" autoComplete="new-password" value={form.data.password} onChange={(event) => form.setData('password', event.target.value)} />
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

export default function UsersIndex({ users, filters: initialFilters, roles }: UsersProps) {
    const currentUserId = usePage().props.auth.user?.id;
    const { filters, setFilter } = useFilters(routes.users.index, initialFilters);
    const [dialog, setDialog] = useState<{ open: boolean; user: User | null; key: number }>({ open: false, user: null, key: 0 });

    const openDialog = (user: User | null) => setDialog((current) => ({ open: true, user, key: current.key + 1 }));

    return (
        <AppLayout title="Pengguna">
            <PageHeader
                title="Manajemen Pengguna"
                description="Akun petugas gudang dan administrator."
                actions={
                    <Button onClick={() => openDialog(null)}>
                        <Plus /> Tambah Pengguna
                    </Button>
                }
            />

            <Card>
                <CardContent className="flex flex-col gap-4 px-0">
                    <div className="px-5">
                        <SearchInput value={filters.search} onChange={(value) => setFilter('search', value)} placeholder="Cari nama atau email…" />
                    </div>
                    {users.data.length === 0 ? (
                        <EmptyState title="Pengguna tidak ditemukan" icon={Users} />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="pl-5">Nama</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Peran</TableHead>
                                    <TableHead className="text-right">Transaksi</TableHead>
                                    <TableHead className="pr-5 text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {users.data.map((user) => (
                                    <TableRow key={user.id}>
                                        <TableCell className="pl-5 font-medium">
                                            {user.name}
                                            {user.id === currentUserId && <span className="ml-2 text-xs text-muted-foreground">(Anda)</span>}
                                        </TableCell>
                                        <TableCell>{user.email}</TableCell>
                                        <TableCell>
                                            <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>{user.role_label}</Badge>
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">{user.transactions_count ?? 0}</TableCell>
                                        <TableCell className="pr-5">
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="icon-sm" onClick={() => openDialog(user)} aria-label={`Ubah ${user.name}`}>
                                                    <Pencil />
                                                </Button>
                                                {user.id !== currentUserId && <ConfirmDelete url={routes.users.show(user.id)} itemName={user.name} />}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                    <Pagination paginator={users} />
                </CardContent>
            </Card>

            <UserFormDialog key={dialog.key} user={dialog.user} roles={roles} open={dialog.open} onOpenChange={(open) => setDialog((current) => ({ ...current, open }))} />
        </AppLayout>
    );
}
