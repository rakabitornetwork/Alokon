import { Head, useForm } from '@inertiajs/react';
import { KeyRound, LoaderCircle, LogIn, Pill, ShieldCheck } from 'lucide-react';
import type { FormEvent } from 'react';

import { AppFooter } from '@/components/app-footer';
import { FormField } from '@/components/form-field';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { routes } from '@/lib/routes';

interface LoginProps {
    demoCredentials: { email: string; password: string } | null;
}

export default function Login({ demoCredentials }: LoginProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(routes.login, { onFinish: () => reset('password') });
    };

    const fillDemo = () => {
        if (demoCredentials) {
            setData({ email: demoCredentials.email, password: demoCredentials.password, remember: true });
        }
    };

    return (
        <div className="relative grid min-h-svh lg:grid-cols-2">
            <Head title="Masuk" />

            <div className="absolute top-4 right-4 z-10">
                <ThemeToggle />
            </div>

            <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-teal-700 via-teal-600 to-emerald-600 p-10 text-white lg:flex">
                <div className="flex items-center gap-3">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
                        <Pill className="size-6" />
                    </span>
                    <div>
                        <p className="text-lg font-bold">SI ALOKON</p>
                        <p className="text-sm text-white/80">Sistem Informasi Alat &amp; Obat Kontrasepsi</p>
                    </div>
                </div>
                <div className="flex flex-col gap-4">
                    <h2 className="text-3xl leading-tight font-bold">
                        Kelola stok ALOKON dengan FEFO,
                        <br />
                        pantau kedaluwarsa lebih awal.
                    </h2>
                    <ul className="flex flex-col gap-2 text-white/90">
                        <li className="flex items-center gap-2">
                            <ShieldCheck className="size-4" /> Distribusi otomatis First Expired, First Out
                        </li>
                        <li className="flex items-center gap-2">
                            <ShieldCheck className="size-4" /> Peringatan kedaluwarsa 30/60/90 hari &amp; stok menipis
                        </li>
                        <li className="flex items-center gap-2">
                            <ShieldCheck className="size-4" /> Kartu stok, laporan mutasi &amp; cetak SBBK
                        </li>
                    </ul>
                </div>
                <p className="text-xs text-white/70">Program Keluarga Berencana · Manajemen Logistik</p>
                <div className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-white/10" />
            </div>

            <div className="relative flex items-center justify-center p-6 pb-20">
                <div className="flex w-full max-w-sm flex-col gap-6">
                    <div className="flex flex-col gap-1 text-center lg:text-left">
                        <span className="mx-auto mb-2 flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground lg:hidden">
                            <Pill className="size-6" />
                        </span>
                        <h1 className="text-2xl font-bold">Masuk ke akun Anda</h1>
                        <p className="text-sm text-muted-foreground">Gunakan email dan kata sandi yang terdaftar.</p>
                    </div>

                    <Card>
                        <CardContent>
                            <form onSubmit={submit} className="flex flex-col gap-4">
                                <FormField label="Email" htmlFor="email" error={errors.email}>
                                    <Input
                                        id="email"
                                        type="email"
                                        autoComplete="username"
                                        autoFocus
                                        value={data.email}
                                        onChange={(event) => setData('email', event.target.value)}
                                        aria-invalid={Boolean(errors.email)}
                                        placeholder="nama@instansi.go.id"
                                        required
                                    />
                                </FormField>

                                <FormField label="Kata Sandi" htmlFor="password" error={errors.password}>
                                    <Input
                                        id="password"
                                        type="password"
                                        autoComplete="current-password"
                                        value={data.password}
                                        onChange={(event) => setData('password', event.target.value)}
                                        aria-invalid={Boolean(errors.password)}
                                        required
                                    />
                                </FormField>

                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={data.remember}
                                        onChange={(event) => setData('remember', event.target.checked)}
                                        className="size-4 rounded border-input accent-primary"
                                    />
                                    Ingat saya
                                </label>

                                <Button type="submit" disabled={processing} className="w-full">
                                    {processing ? <LoaderCircle className="animate-spin" /> : <LogIn />}
                                    Masuk
                                </Button>

                                {demoCredentials && (
                                    <Button type="button" variant="outline" onClick={fillDemo} className="w-full">
                                        <KeyRound />
                                        Auto-fill Demo Admin
                                    </Button>
                                )}
                            </form>
                        </CardContent>
                    </Card>

                    {demoCredentials && (
                        <p className="text-center text-xs text-muted-foreground">
                            Demo: <code className="font-mono">{demoCredentials.email}</code> / <code className="font-mono">{demoCredentials.password}</code>
                        </p>
                    )}
                </div>
                <AppFooter className="absolute inset-x-6 bottom-4" />
            </div>
        </div>
    );
}
