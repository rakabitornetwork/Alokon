import { Link } from '@inertiajs/react';

import { cn, formatNumber } from '@/lib/utils';
import type { Paginated } from '@/types';

function cleanLabel(label: string): string {
    return label.replace('&laquo;', '‹').replace('&raquo;', '›').replace('Previous', '').replace('Next', '').trim();
}

export function Pagination<T>({ paginator }: { paginator: Paginated<T> }) {
    const { meta } = paginator;

    if (meta.total === 0) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 pt-4 text-sm">
            <p className="text-muted-foreground">
                Menampilkan {formatNumber(meta.from ?? 0)}–{formatNumber(meta.to ?? 0)} dari {formatNumber(meta.total)} data
            </p>
            {meta.last_page > 1 && (
                <div className="flex flex-wrap items-center gap-1">
                    {meta.links.map((link, index) =>
                        link.url ? (
                            <Link
                                key={`${link.label}-${index}`}
                                href={link.url}
                                preserveScroll
                                preserveState
                                className={cn(
                                    'flex h-8 min-w-8 items-center justify-center rounded-md border px-2 text-sm transition-colors hover:bg-accent',
                                    link.active && 'border-primary bg-primary text-primary-foreground hover:bg-primary/90',
                                )}
                            >
                                {cleanLabel(link.label)}
                            </Link>
                        ) : (
                            <span key={`${link.label}-${index}`} className="flex h-8 min-w-8 items-center justify-center px-2 text-muted-foreground">
                                {cleanLabel(link.label)}
                            </span>
                        ),
                    )}
                </div>
            )}
        </div>
    );
}
