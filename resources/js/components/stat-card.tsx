import type { LucideIcon } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type StatTone = 'primary' | 'info' | 'warning' | 'destructive' | 'success';

const toneStyles: Record<StatTone, { card: string; icon: string }> = {
    primary: {
        card: 'border-primary/25 bg-gradient-to-br from-primary/20 via-primary/8 to-card',
        icon: 'bg-gradient-to-br from-teal-400 to-primary text-primary-foreground shadow-primary/30',
    },
    info: {
        card: 'border-sky-500/25 bg-gradient-to-br from-sky-500/20 via-indigo-500/8 to-card',
        icon: 'bg-gradient-to-br from-sky-400 to-indigo-600 text-white shadow-sky-500/30',
    },
    warning: {
        card: 'border-warning/35 bg-gradient-to-br from-warning/25 via-orange-400/8 to-card',
        icon: 'bg-gradient-to-br from-amber-300 to-orange-500 text-white shadow-orange-500/30',
    },
    destructive: {
        card: 'border-destructive/25 bg-gradient-to-br from-destructive/20 via-rose-500/8 to-card',
        icon: 'bg-gradient-to-br from-rose-400 to-destructive text-white shadow-destructive/30',
    },
    success: {
        card: 'border-success/25 bg-gradient-to-br from-success/20 via-emerald-500/8 to-card',
        icon: 'bg-gradient-to-br from-emerald-400 to-success text-white shadow-success/30',
    },
};

export function StatCard({ label, value, hint, icon: Icon, tone = 'primary' }: { label: string; value: string; hint?: string; icon: LucideIcon; tone?: StatTone }) {
    const styles = toneStyles[tone];

    return (
        <Card className={cn('flex-row items-center gap-4 px-5', styles.card)}>
            <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-lg shadow-md', styles.icon)}>
                <Icon className="size-5" />
            </span>
            <div className="min-w-0">
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="text-2xl font-bold tracking-tight tabular-nums">{value}</p>
                {hint && <p className="truncate text-xs text-muted-foreground">{hint}</p>}
            </div>
        </Card>
    );
}
