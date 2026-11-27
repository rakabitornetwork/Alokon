import { Head, Link, router, usePage } from '@inertiajs/react';
import { LogOut, Menu, Pill, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import { AppFooter } from '@/components/app-footer';
import { AppSidebar } from '@/components/app-sidebar';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

interface AppLayoutProps {
    title: string;
    children: ReactNode;
}

function Brand() {
    return (
        <Link href={routes.dashboard} className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-900/25 ring-1 ring-white/30 dark:from-teal-300 dark:to-emerald-500 dark:text-teal-950">
                <Pill className="size-5" />
            </span>
            <span className="flex flex-col leading-tight">
                <span className="text-sm font-bold text-teal-950 dark:text-white">SI ALOKON</span>
                <span className="text-[11px] text-teal-800/70 dark:text-teal-100/70">Inventori &amp; Distribusi KB</span>
            </span>
        </Link>
    );
}

export default function AppLayout({ title, children }: AppLayoutProps) {
    const { props } = usePage();
    const user = props.auth.user;
    const [mobileOpen, setMobileOpen] = useState(false);
    const initials = (user?.name ?? '?')
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    return (
        <div className="min-h-svh bg-background">
            <Head title={title} />

            <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-teal-900/10 bg-gradient-to-b from-white via-teal-50 to-teal-100 dark:border-white/10 dark:from-slate-900 dark:via-teal-950 dark:to-slate-950 shadow-xl lg:flex">
                <div className="flex h-16 items-center border-b border-teal-900/10 px-5 dark:border-white/10">
                    <Brand />
                </div>
                <AppSidebar />
            </aside>

            <div className={cn('fixed inset-0 z-40 lg:hidden', mobileOpen ? 'pointer-events-auto' : 'pointer-events-none')}>
                <div className={cn('absolute inset-0 bg-black/50 transition-opacity', mobileOpen ? 'opacity-100' : 'opacity-0')} onClick={() => setMobileOpen(false)} />
                <aside className={cn('absolute inset-y-0 left-0 flex w-72 flex-col border-r border-teal-900/10 bg-gradient-to-b from-white via-teal-50 to-teal-100 dark:border-white/10 dark:from-slate-900 dark:via-teal-950 dark:to-slate-950 transition-transform', mobileOpen ? 'translate-x-0' : '-translate-x-full')}>
                    <div className="flex h-16 items-center justify-between border-b border-teal-900/10 px-5 dark:border-white/10">
                        <Brand />
                        <Button variant="ghost" size="icon-sm" className="text-teal-900 hover:bg-teal-900/10 hover:text-teal-950 dark:text-white dark:hover:bg-white/10 dark:hover:text-white" onClick={() => setMobileOpen(false)} aria-label="Tutup menu">
                            <X />
                        </Button>
                    </div>
                    <AppSidebar onNavigate={() => setMobileOpen(false)} />
                </aside>
            </div>

            <div className="flex min-h-svh flex-col lg:pl-64">
                <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-teal-900/10 bg-gradient-to-r from-white via-teal-50 to-teal-100 px-4 text-teal-950 shadow-md dark:border-white/10 dark:from-slate-900 dark:via-teal-950 dark:to-slate-900 dark:text-white sm:px-6">
                    <Button variant="ghost" size="icon" className="text-teal-900 hover:bg-teal-900/10 hover:text-teal-950 dark:text-white dark:hover:bg-white/10 dark:hover:text-white lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Buka menu">
                        <Menu />
                    </Button>
                    <h1 className="flex-1 truncate text-base font-semibold">{title}</h1>
                    <ThemeToggle />
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button className="flex items-center gap-2 rounded-full p-0.5 pr-2 text-left outline-none hover:bg-teal-900/10 dark:hover:bg-white/10 focus-visible:ring-[3px] focus-visible:ring-ring/50">
                                <span className="flex size-8 items-center justify-center rounded-full bg-teal-700/15 text-xs font-semibold text-teal-900 ring-1 ring-teal-700/25 dark:bg-white/20 dark:text-white dark:ring-white/30">{initials}</span>
                                <span className="hidden flex-col leading-tight sm:flex">
                                    <span className="text-sm font-medium">{user?.name}</span>
                                    <span className="text-[11px] text-teal-800/70 dark:text-teal-100/75">{user?.role_label}</span>
                                </span>
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>
                                <span className="block">{user?.name}</span>
                                <span className="block text-xs font-normal text-muted-foreground">{user?.email}</span>
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onSelect={() => router.post(routes.logout)} className="text-destructive focus:text-destructive">
                                <LogOut />
                                Keluar
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </header>

                <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 sm:p-6">{children}</main>

                <div className="sticky bottom-0 z-10 border-t bg-background/95 backdrop-blur">
                    <AppFooter className="mx-auto w-full max-w-7xl px-4 py-3 sm:px-6" />
                </div>
            </div>
        </div>
    );
}
