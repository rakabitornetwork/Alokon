import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
    return twMerge(clsx(inputs));
}

const numberFormatter = new Intl.NumberFormat('id-ID');
const currencyFormatter = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const dateFormatter = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });

export function formatNumber(value: number): string {
    return numberFormatter.format(value);
}

export function formatCurrency(value: number): string {
    return currencyFormatter.format(value);
}

/** Format a `YYYY-MM-DD` date string without timezone drift. */
export function formatDate(value: string | null | undefined): string {
    if (!value) {
        return '-';
    }

    const [year, month, day] = value.slice(0, 10).split('-').map(Number);

    return dateFormatter.format(new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1));
}

export function todayIso(): string {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60_000;

    return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export type ExpiryLevel = 'expired' | 'critical' | 'warning' | 'notice' | 'safe';

/** Bucket a batch by days to expiry: expired, ≤30, ≤60, ≤90 days, or safe. */
export function expiryLevel(daysToExpiry: number): ExpiryLevel {
    if (daysToExpiry < 0) {
        return 'expired';
    }

    if (daysToExpiry <= 30) {
        return 'critical';
    }

    if (daysToExpiry <= 60) {
        return 'warning';
    }

    if (daysToExpiry <= 90) {
        return 'notice';
    }

    return 'safe';
}
