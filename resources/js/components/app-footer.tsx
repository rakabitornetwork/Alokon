import { usePage } from '@inertiajs/react';

import { cn } from '@/lib/utils';

export function AppFooter({ className }: { className?: string }) {
    const { appName } = usePage().props;

    return (
        <footer className={cn('flex flex-col items-center justify-between gap-1 text-xs text-muted-foreground sm:flex-row', className)}>
            <p>
                &copy; {new Date().getFullYear()} {appName}. Hak cipta dilindungi.
            </p>
            <p>
                Powered by <span className="font-semibold text-foreground">Amon - Teslatech</span>
            </p>
        </footer>
    );
}
