<?php

namespace App\Models;

use Database\Factories\StockTransactionItemFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['stock_transaction_id', 'contraceptive_batch_id', 'quantity', 'notes'])]
class StockTransactionItem extends Model
{
    /** @use HasFactory<StockTransactionItemFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<StockTransaction, $this>
     */
    public function stockTransaction(): BelongsTo
    {
        return $this->belongsTo(StockTransaction::class);
    }

    /**
     * @return BelongsTo<ContraceptiveBatch, $this>
     */
    public function batch(): BelongsTo
    {
        return $this->belongsTo(ContraceptiveBatch::class, 'contraceptive_batch_id');
    }
}
