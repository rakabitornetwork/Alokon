import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';
import type { UpdateStatus, UpdateStep } from '@/types';

const COMMANDS: Record<string, string> = {
    fetch: 'git fetch --prune origin',
    maintenance: 'php artisan down --retry=30 --refresh=15',
    backup: 'backup-database --compress',
    pull: 'git pull --ff-only origin',
    dependencies: 'composer install --no-interaction --optimize-autoloader',
    migrate: 'php artisan optimize:clear && php artisan migrate --force',
    optimize: 'php artisan optimize && php artisan queue:restart',
    finish: 'php artisan up',
};

const SPINNER_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

function prefersReducedMotion(): boolean {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Cycle through braille spinner frames while `active`. */
function useSpinner(active: boolean): string {
    const [frame, setFrame] = useState(0);

    useEffect(() => {
        if (!active) {
            return;
        }

        const timer = window.setInterval(() => setFrame((current) => (current + 1) % SPINNER_FRAMES.length), 80);

        return () => window.clearInterval(timer);
    }, [active]);

    return SPINNER_FRAMES[frame] ?? '⠋';
}

/** Reveal `text` one character at a time while `active`; otherwise show it whole. */
function useTypewriter(text: string, active: boolean): string {
    const [length, setLength] = useState(0);

    useEffect(() => {
        if (!active || prefersReducedMotion()) {
            return;
        }

        setLength(0);
        const timer = window.setInterval(() => {
            setLength((current) => {
                if (current >= text.length) {
                    window.clearInterval(timer);

                    return current;
                }

                return current + 1;
            });
        }, 22);

        return () => window.clearInterval(timer);
    }, [text, active]);

    return active && !prefersReducedMotion() ? text.slice(0, length) : text;
}

function Cursor() {
    return <span aria-hidden className="terminal-cursor ml-0.5 inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-emerald-400" />;
}

function CommandLine({ step, spinner, branch }: { step: UpdateStep; spinner: string; branch: string | null }) {
    const running = step.status === 'running';
    const command = step.key === 'pull' && branch ? `${COMMANDS.pull} ${branch}` : (COMMANDS[step.key] ?? step.key);
    const typed = useTypewriter(command, running);

    return (
        <div className="terminal-line">
            <p className="break-all">
                <span className="text-emerald-400 select-none">$ </span>
                <span className="text-slate-100">{typed}</span>
                {running && typed.length < command.length && <Cursor />}
            </p>

            {step.output && step.status !== 'pending' && step.status !== 'running' && (
                <pre className="mt-1 border-l border-slate-700 pl-3 text-xs leading-relaxed break-words whitespace-pre-wrap text-slate-400">{step.output}</pre>
            )}

            <p className="mt-1 pl-3 text-xs">
                {step.status === 'running' && (
                    <span className="text-amber-300">
                        {spinner} {step.label}…
                    </span>
                )}
                {step.status === 'done' && <span className="text-emerald-400">✓ {step.label}</span>}
                {step.status === 'failed' && <span className="text-rose-400">✗ {step.label} gagal</span>}
                {step.status === 'skipped' && <span className="text-slate-500">– {step.label} dilewati</span>}
            </p>
        </div>
    );
}

export function UpdateTerminal({ status, branch }: { status: UpdateStatus; branch: string | null }) {
    const busy = status.state === 'queued' || status.state === 'running';
    const spinner = useSpinner(busy);
    const bodyRef = useRef<HTMLDivElement>(null);
    const visibleSteps = status.steps.filter((step) => step.status !== 'pending');

    useEffect(() => {
        bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }, [status]);

    return (
        <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-950 shadow-lg" role="log" aria-live="polite" aria-label="Log proses pembaruan">
            <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2.5">
                <span className="size-3 rounded-full bg-rose-500" />
                <span className="size-3 rounded-full bg-amber-400" />
                <span className="size-3 rounded-full bg-emerald-500" />
                <span className="ml-3 flex-1 truncate font-mono text-xs text-slate-400">alokon — app:update</span>
                {busy && <span className="font-mono text-xs text-amber-300">{spinner} berjalan</span>}
            </div>

            <div ref={bodyRef} className="flex max-h-96 min-h-48 flex-col gap-3 overflow-y-auto p-4 font-mono text-sm">
                {status.state === 'queued' && visibleSteps.length === 0 && (
                    <p className="text-slate-400">
                        {spinner} Menunggu proses pembaruan dimulai…
                        <Cursor />
                    </p>
                )}

                {visibleSteps.map((step) => (
                    <CommandLine key={step.key} step={step} spinner={spinner} branch={branch} />
                ))}

                {status.state === 'success' && (
                    <p className={cn('terminal-line font-semibold text-emerald-400')}>
                        ✔ Pembaruan selesai
                        <Cursor />
                    </p>
                )}

                {status.state === 'failed' && (
                    <div className="terminal-line">
                        <p className="font-semibold text-rose-400">✘ Pembaruan gagal</p>
                        {status.error && <pre className="mt-1 text-xs break-words whitespace-pre-wrap text-rose-300">{status.error}</pre>}
                    </div>
                )}

                {status.state === 'running' && visibleSteps.every((step) => step.status !== 'running') && (
                    <p className="text-slate-500">
                        <Cursor />
                    </p>
                )}
            </div>
        </div>
    );
}
