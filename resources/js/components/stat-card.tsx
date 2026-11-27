import type { LucideIcon } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type StatTone = 'primary' | 'info' | 'violet' | 'warning' | 'destructive' | 'success';

const toneStyles: Record<StatTone, string> = {
    primary: 'bg-gradient-to-br from-teal-500 via-teal-600 to-cyan-700 shadow-teal-600/30',
    info: 'bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700 shadow-blue-600/30',
    violet: 'bg-gradient-to-br from-violet-500 via-purple-600 to-fuchsia-700 shadow-purple-600/30',
    warning: 'bg-gradient-to-br from-amber-400 via-orange-500 to-orange-600 shadow-orange-500/30',
    destructive: 'bg-gradient-to-br from-rose-500 via-red-600 to-red-700 shadow-red-600/30',
    success: 'bg-gradient-to-br from-emerald-500 via-green-600 to-teal-700 shadow-emerald-600/30',
};

export function StatCard({ label, value, hint, icon: Icon, tone = 'primary' }: { label: string; value: string; hint?: string; icon: LucideIcon; tone?: StatTone }) {
    return (
        <Card className={cn('relative flex-row items-center gap-4 overflow-hidden border-0 px-5 text-white shadow-lg', toneStyles[tone])}>
            <span aria-hidden className="pointer-events-none absolute -top-8 -right-8 size-28 rounded-full bg-white/10" />
            <span className="relative flex size-11 shrink-0 items-center justify-center rounded-lg bg-white/20 ring-1 ring-white/30 backdrop-blur-sm">
                <Icon className="size-5" />
            </span>
            <div className="relative min-w-0">
                <p className="text-sm font-medium text-white/85">{label}</p>
                <p className="text-2xl font-bold tracking-tight tabular-nums">{value}</p>
                {hint && <p className="truncate text-xs text-white/80">{hint}</p>}
            </div>
        </Card>
    );
}
