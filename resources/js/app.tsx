import '../css/app.css';

import { createInertiaApp, type ResolvedComponent, router } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import { Toaster, toast } from 'sonner';

import type { Toast } from '@/types';

const appName = import.meta.env.VITE_APP_NAME || 'SI ALOKON';

function showToast(message: Toast | undefined): void {
    if (!message) {
        return;
    }

    if (message.type === 'error') {
        toast.error(message.message);
    } else {
        toast.success(message.message);
    }
}

router.on('flash', (event) => showToast(event.detail.flash.toast));

createInertiaApp({
    title: (title) => (title ? `${title} · ${appName}` : appName),
    resolve: async (name) => {
        const pages = import.meta.glob<{ default: ResolvedComponent }>('./pages/**/*.tsx');
        const page = pages[`./pages/${name}.tsx`];

        if (!page) {
            throw new Error(`Halaman tidak ditemukan: ${name}`);
        }

        return (await page()).default;
    },
    setup({ el, App, props }) {
        if (!el) {
            return;
        }

        createRoot(el).render(
            <>
                <App {...props} />
                <Toaster richColors position="top-right" closeButton theme="system" />
            </>,
        );
        showToast(props.initialPage.flash?.toast);
    },
    progress: {
        color: '#0d9488',
    },
});
