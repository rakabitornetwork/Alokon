import { ArrowDownToLine, ArrowUpFromLine, ClipboardCheck, Trash2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { expiryLevel } from '@/lib/utils';
import type { TransactionType } from '@/types';

export function ExpiryBadge({ days }: { days: number }) {
    const level = expiryLevel(days);

    switch (level) {
        case 'expired':
            return <Badge variant="destructive">Kedaluwarsa {Math.abs(days)} hari lalu</Badge>;
        case 'critical':
            return <Badge variant="destructive">{days} hari lagi</Badge>;
        case 'warning':
            return <Badge variant="warning">{days} hari lagi</Badge>;
        case 'notice':
            return <Badge variant="secondary">{days} hari lagi</Badge>;
        case 'safe':
            return <Badge variant="success">Aman ({Math.round(days / 30)} bln)</Badge>;
    }
}

const transactionStyles: Record<TransactionType, { variant: 'success' | 'default' | 'warning' | 'destructive'; icon: typeof ArrowDownToLine }> = {
    in: { variant: 'success', icon: ArrowDownToLine },
    out: { variant: 'default', icon: ArrowUpFromLine },
    adjustment: { variant: 'warning', icon: ClipboardCheck },
    expired: { variant: 'destructive', icon: Trash2 },
};

export function TransactionTypeBadge({ type, label }: { type: TransactionType; label: string }) {
    const style = transactionStyles[type];

    return (
        <Badge variant={style.variant}>
            <style.icon />
            {label}
        </Badge>
    );
}

export function StockBadge({ stock, minStock }: { stock: number; minStock: number }) {
    if (stock === 0) {
        return <Badge variant="destructive">Habis</Badge>;
    }

    if (stock < minStock) {
        return <Badge variant="warning">Menipis</Badge>;
    }

    return <Badge variant="success">Aman</Badge>;
}
