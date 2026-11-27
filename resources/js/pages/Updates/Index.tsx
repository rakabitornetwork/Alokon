import { router } from '@inertiajs/react';
import { AlertTriangle, CheckCircle2, CircleDashed, CloudDownload, GitCommitHorizontal, Loader2, MinusCircle, RefreshCw, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useJson } from '@/hooks/use-json';
import AppLayout from '@/layouts/app-layout';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { UpdateCheck, UpdateRequirement, UpdateStatus, UpdateStep, UpdateVersion } from '@/types';

interface UpdatesProps {
    version: UpdateVersion | null;
    requirements: UpdateRequirement[];
    status: UpdateStatus;
}

const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

function formatDateTime(value: string | null): string {
    return value ? dateTimeFormatter.format(new Date(value)) : '-';
}

function StepIcon({ status }: { status: UpdateStep['status'] }) {
    const className = 'mt-0.5 size-4 shrink-0';

    switch (status) {
        case 'done':
            return <CheckCircle2 className={cn(className, 'text-success')} />;
        case 'running':
            return <Loader2 className={cn(className, 'animate-spin text-primary')} />;
        case 'failed':
            return <XCircle className={cn(className, 'text-destructive')} />;
        case 'skipped':
            return <MinusCircle className={cn(className, 'text-muted-foreground')} />;
        default:
            return <CircleDashed className={cn(className, 'text-muted-foreground')} />;
    }
}

function ProgressCard({ status }: { status: UpdateStatus }) {
    const stateBadge = {
        queued: <Badge variant="warning">Mengantre</Badge>,
        running: <Badge variant="warning">Berjalan</Badge>,
        success: <Badge variant="success">Selesai</Badge>,
        failed: <Badge variant="destructive">Gagal</Badge>,
        idle: null,
    }[status.state];

    return (
        <Card>
            <CardHeader>
                <div>
                    <CardTitle>Progres pembaruan</CardTitle>
                    <CardDescription>
                        Dimulai {formatDateTime(status.started_at)}
                        {status.finished_at && ` · selesai ${formatDateTime(status.finished_at)}`}
                    </CardDescription>
                </div>
                {stateBadge}
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                {status.error && (
                    <div className="flex gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                        <pre className="font-sans text-wrap break-words whitespace-pre-wrap">{status.error}</pre>
                    </div>
                )}
                {status.state === 'failed' && status.backup && <p className="text-sm text-muted-foreground">Backup database sebelum pembaruan: {status.backup}</p>}
                <ol className="flex flex-col gap-3">
                    {status.steps.map((step) => (
                        <li key={step.key} className="flex gap-3">
                            <StepIcon status={step.status} />
                            <div className="min-w-0 flex-1">
                                <p className={cn('text-sm font-medium', step.status === 'pending' && 'text-muted-foreground')}>{step.label}</p>
                                {step.output && step.status !== 'pending' && (
                                    <pre className="mt-1 max-h-40 overflow-auto rounded-md bg-muted p-2 font-mono text-xs break-words whitespace-pre-wrap text-muted-foreground">{step.output}</pre>
                                )}
                            </div>
                        </li>
                    ))}
                </ol>
                {status.state === 'success' && <p className="text-sm text-muted-foreground">Selesai. Muat ulang halaman bila tampilan belum berubah.</p>}
            </CardContent>
        </Card>
    );
}

export default function UpdatesIndex({ version, requirements, status: initialStatus }: UpdatesProps) {
    const [status, setStatus] = useState(initialStatus);
    const [checkUrl, setCheckUrl] = useState<string | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [skipBackup, setSkipBackup] = useState(false);
    const [starting, setStarting] = useState(false);
    const check = useJson<UpdateCheck>(checkUrl);

    const busy = status.state === 'queued' || status.state === 'running';
    const ready = requirements.every((requirement) => requirement.ok);

    useEffect(() => setStatus(initialStatus), [initialStatus]);

    useEffect(() => {
        if (!busy) {
            return;
        }

        const timer = window.setInterval(() => {
            fetch(routes.updates.status, { headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin' })
                .then((response) => (response.ok ? (response.json() as Promise<UpdateStatus>) : null))
                .then((next) => {
                    if (!next) {
                        return;
                    }

                    setStatus(next);

                    if (next.state !== 'queued' && next.state !== 'running') {
                        router.reload({ only: ['version', 'requirements'] });
                    }
                })
                .catch(() => undefined);
        }, 2000);

        return () => window.clearInterval(timer);
    }, [busy]);

    const startUpdate = () => {
        router.post(
            routes.updates.store,
            { skip_backup: skipBackup },
            {
                preserveScroll: true,
                onStart: () => setStarting(true),
                onFinish: () => {
                    setStarting(false);
                    setConfirmOpen(false);
                },
            },
        );
    };

    return (
        <AppLayout title="Pembaruan Aplikasi">
            <PageHeader
                title="Pembaruan Aplikasi"
                description="Tarik kode terbaru dari repositori, instal dependensi, dan jalankan migrasi langsung dari aplikasi."
                actions={
                    <Button variant="outline" onClick={() => setCheckUrl(`${routes.updates.check}?t=${Date.now()}`)} disabled={busy || check.loading || !ready}>
                        {check.loading ? <Loader2 className="animate-spin" /> : <RefreshCw />} Periksa Pembaruan
                    </Button>
                }
            />

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Versi terpasang</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {version ? (
                            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                                <dt className="text-muted-foreground">Commit</dt>
                                <dd className="font-mono">{version.short_hash}</dd>
                                <dt className="text-muted-foreground">Branch</dt>
                                <dd>{version.branch}</dd>
                                <dt className="text-muted-foreground">Pesan</dt>
                                <dd>{version.subject}</dd>
                                <dt className="text-muted-foreground">Tanggal</dt>
                                <dd>{formatDateTime(version.date)}</dd>
                            </dl>
                        ) : (
                            <p className="text-sm text-muted-foreground">Informasi versi tidak tersedia.</p>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Prasyarat server</CardTitle>
                        {ready ? <Badge variant="success">Siap</Badge> : <Badge variant="destructive">Belum siap</Badge>}
                    </CardHeader>
                    <CardContent>
                        <ul className="flex flex-col gap-2.5">
                            {requirements.map((requirement) => (
                                <li key={requirement.key} className="flex gap-2 text-sm">
                                    {requirement.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />}
                                    <div className="min-w-0">
                                        <p className="font-medium">{requirement.label}</p>
                                        <p className="text-xs break-words text-muted-foreground">{requirement.detail}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <div>
                        <CardTitle>Pembaruan tersedia</CardTitle>
                        <CardDescription>Klik “Periksa Pembaruan” untuk membandingkan dengan repositori.</CardDescription>
                    </div>
                    {check.data && check.data.behind > 0 && (
                        <Button onClick={() => setConfirmOpen(true)} disabled={busy}>
                            <CloudDownload /> Perbarui Sekarang
                        </Button>
                    )}
                </CardHeader>
                <CardContent>
                    {check.error ? (
                        <p className="text-sm text-destructive">{check.error}</p>
                    ) : check.loading ? (
                        <p className="text-sm text-muted-foreground">Memeriksa repositori…</p>
                    ) : check.data ? (
                        check.data.behind === 0 ? (
                            <EmptyState title="Aplikasi sudah versi terbaru" icon={CheckCircle2} />
                        ) : (
                            <div className="flex flex-col gap-3">
                                <p className="text-sm">
                                    <strong>{check.data.behind}</strong> commit baru di <span className="font-mono">origin/{check.data.branch}</span>
                                </p>
                                <ul className="flex flex-col divide-y rounded-lg border">
                                    {check.data.commits.map((commit) => (
                                        <li key={commit.hash} className="flex items-start gap-3 p-3 text-sm">
                                            <GitCommitHorizontal className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                            <div className="min-w-0 flex-1">
                                                <p className="font-medium break-words">{commit.subject}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    <span className="font-mono">{commit.hash}</span> · {commit.author} · {formatDateTime(commit.date)}
                                                </p>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )
                    ) : (
                        <p className="text-sm text-muted-foreground">Belum diperiksa.</p>
                    )}
                </CardContent>
            </Card>

            {status.state !== 'idle' && <ProgressCard status={status} />}

            <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Perbarui aplikasi sekarang?</DialogTitle>
                        <DialogDescription>
                            Aplikasi akan masuk mode pemeliharaan selama pembaruan berjalan, sehingga pengguna lain sementara tidak dapat mengaksesnya. Database dicadangkan sebelum migrasi.
                        </DialogDescription>
                    </DialogHeader>
                    <label className="flex items-start gap-2 text-sm">
                        <input type="checkbox" className="mt-0.5 size-4" checked={skipBackup} onChange={(event) => setSkipBackup(event.target.checked)} />
                        <span>Lewati backup database (tidak disarankan)</span>
                    </label>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)}>
                            Batal
                        </Button>
                        <Button type="button" onClick={startUpdate} disabled={starting}>
                            {starting && <Loader2 className="animate-spin" />} Mulai Pembaruan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
