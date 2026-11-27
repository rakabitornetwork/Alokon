import type { LucideIcon } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function StatCard({ label, value, hint, icon: Icon, tone = 'primary' }: { label: string; value: string; hint?: string; icon: LucideIcon; tone?: 'primary' | 'warning' | 'destructive' | 'success' }) {
    const toneClass = {
        primary: 'bg-primary/12 text-primary',
        warning: 'bg-warning/20 text-amber-700 dark:text-warning',
        destructive: 'bg-destructive/12 text-destructive',
        success: 'bg-success/15 text-success',
    }[tone];

    return (
        <Card className="flex-row items-center gap-4 px-5">
            <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-lg', toneClass)}>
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
