import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark' | 'system';

function readStoredTheme(): Theme {
    try {
        const stored = localStorage.getItem('theme');

        return stored === 'light' || stored === 'dark' ? stored : 'system';
    } catch {
        return 'system';
    }
}

function applyTheme(theme: Theme): void {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && prefersDark));
}

export function useTheme(): { theme: Theme; setTheme: (theme: Theme) => void } {
    const [theme, setThemeState] = useState<Theme>(readStoredTheme);

    useEffect(() => {
        applyTheme(theme);

        if (theme !== 'system') {
            return;
        }

        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const listener = () => applyTheme('system');
        media.addEventListener('change', listener);

        return () => media.removeEventListener('change', listener);
    }, [theme]);

    const setTheme = (next: Theme) => {
        try {
            localStorage.setItem('theme', next);
        } catch {
            // Storage may be unavailable (private mode); the theme still applies for this session.
        }

        setThemeState(next);
    };

    return { theme, setTheme };
}
