import { Link, usePage } from '@inertiajs/react';
import {
    ArrowDownToLine,
    ArrowUpFromLine,
    Boxes,
    CloudDownload,
    Building2,
    ClipboardCheck,
    FileSpreadsheet,
    History,
    LayoutDashboard,
    type LucideIcon,
    Package,
    ScrollText,
    Tags,
    Trash2,
    Users,
} from 'lucide-react';

import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

interface NavItem {
    title: string;
    href: string;
    icon: LucideIcon;
    adminOnly?: boolean;
    badge?: 'expiring';
}

interface NavGroup {
    label: string;
    items: NavItem[];
}

const navigation: NavGroup[] = [
    {
        label: 'Utama',
        items: [{ title: 'Dashboard', href: routes.dashboard, icon: LayoutDashboard }],
    },
    {
        label: 'Transaksi',
        items: [
            { title: 'Stok Masuk', href: routes.stockIn.create, icon: ArrowDownToLine },
            { title: 'Distribusi Faskes', href: routes.stockOut.create, icon: ArrowUpFromLine },
            { title: 'Stock Opname', href: routes.adjustments.create, icon: ClipboardCheck },
            { title: 'Pemusnahan', href: routes.disposals.create, icon: Trash2 },
            { title: 'Riwayat Transaksi', href: routes.transactions.index, icon: History },
        ],
    },
    {
        label: 'Master Data',
        items: [
            { title: 'Data ALOKON', href: routes.contraceptives.index, icon: Package },
            { title: 'Batch & Kedaluwarsa', href: routes.batches.index, icon: Boxes, badge: 'expiring' },
            { title: 'Kategori', href: routes.categories.index, icon: Tags },
            { title: 'Faskes Tujuan', href: routes.facilities.index, icon: Building2 },
        ],
    },
    {
        label: 'Laporan',
        items: [
            { title: 'Kartu Stok', href: routes.reports.stockCard, icon: ScrollText },
            { title: 'Mutasi Bulanan', href: routes.reports.mutation, icon: FileSpreadsheet },
        ],
    },
    {
        label: 'Administrasi',
        items: [
            { title: 'Pengguna', href: routes.users.index, icon: Users, adminOnly: true },
            { title: 'Pembaruan Aplikasi', href: routes.updates.index, icon: CloudDownload, adminOnly: true },
        ],
    },
];

function isActive(currentUrl: string, href: string): boolean {
    const path = currentUrl.split('?')[0] ?? '';

    if (href === '/') {
        return path === '/';
    }

    const section = href.replace(/\/create$/, '');

    return path === href || path.startsWith(`${section}/`) || path === section;
}

export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
    const { url, props } = usePage();
    const isAdmin = props.auth.user?.role === 'admin';
    const expiringCount = props.alerts?.expiring ?? 0;

    return (
        <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
            {navigation.map((group) => {
                const items = group.items.filter((item) => !item.adminOnly || isAdmin);

                if (items.length === 0) {
                    return null;
                }

                return (
                    <div key={group.label} className="flex flex-col gap-1">
                        <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-teal-800/60 uppercase dark:text-teal-200/60">{group.label}</p>
                        {items.map((item) => {
                            const active = isActive(url, item.href);

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={onNavigate}
                                    prefetch
                                    className={cn(
                                        'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-teal-900/80 transition-colors hover:bg-teal-900/10 hover:text-teal-950 dark:text-teal-50/80 dark:hover:bg-white/10 dark:hover:text-white',
                                        active && 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-md shadow-teal-700/25 hover:text-white dark:from-white/25 dark:to-white/10 dark:shadow-sm dark:ring-1 dark:ring-white/20 dark:hover:text-white',
                                    )}
                                >
                                    <item.icon className="size-4" />
                                    <span className="flex-1">{item.title}</span>
                                    {item.badge === 'expiring' && expiringCount > 0 && (
                                        <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                            {expiringCount}
                                        </span>
                                    )}
                                </Link>
                            );
                        })}
                    </div>
                );
            })}
        </nav>
    );
}
