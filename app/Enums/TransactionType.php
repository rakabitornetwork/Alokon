<?php

namespace App\Enums;

enum TransactionType: string
{
    case In = 'in';
    case Out = 'out';
    case Adjustment = 'adjustment';
    case Expired = 'expired';

    public function label(): string
    {
        return match ($this) {
            self::In => 'Penerimaan',
            self::Out => 'Distribusi',
            self::Adjustment => 'Penyesuaian / Opname',
            self::Expired => 'Pemusnahan (Rusak/ED)',
        };
    }

    /**
     * Prefix used when generating document reference numbers.
     */
    public function referencePrefix(): string
    {
        return match ($this) {
            self::In => 'BPB',
            self::Out => 'SBBK',
            self::Adjustment => 'ADJ',
            self::Expired => 'BAP',
        };
    }

    /**
     * Convert a stored item quantity into its signed effect on stock.
     *
     * Adjustment quantities are already stored signed; all other types store positive values.
     */
    public function signedQuantity(int $quantity): int
    {
        return match ($this) {
            self::In, self::Adjustment => $quantity,
            self::Out, self::Expired => -$quantity,
        };
    }
}
