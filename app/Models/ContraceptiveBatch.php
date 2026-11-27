<?php

namespace App\Models;

use Database\Factories\ContraceptiveBatchFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['contraceptive_id', 'batch_number', 'expired_date', 'initial_qty', 'current_qty', 'unit_price'])]
class ContraceptiveBatch extends Model
{
    /** @use HasFactory<ContraceptiveBatchFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'expired_date' => 'date',
            'initial_qty' => 'integer',
            'current_qty' => 'integer',
            'unit_price' => 'decimal:2',
        ];
    }

    /**
     * @return BelongsTo<Contraceptive, $this>
     */
    public function contraceptive(): BelongsTo
    {
        return $this->belongsTo(Contraceptive::class);
    }

    /**
     * @return HasMany<StockTransactionItem, $this>
     */
    public function transactionItems(): HasMany
    {
        return $this->hasMany(StockTransactionItem::class);
    }

    /**
     * Batches that still hold stock.
     *
     * @param  Builder<ContraceptiveBatch>  $query
     */
    #[Scope]
    protected function inStock(Builder $query): void
    {
        $query->where('current_qty', '>', 0);
    }

    /**
     * Batches that may still be distributed (not yet expired), ordered First Expired, First Out.
     *
     * @param  Builder<ContraceptiveBatch>  $query
     */
    #[Scope]
    protected function distributable(Builder $query): void
    {
        $query->where('current_qty', '>', 0)
            ->whereDate('expired_date', '>=', today())
            ->orderBy('expired_date')
            ->orderBy('id');
    }

    public function isExpired(): bool
    {
        return $this->expired_date->lt(today());
    }
}
