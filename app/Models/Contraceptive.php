<?php

namespace App\Models;

use App\Enums\ContraceptiveUnit;
use Database\Factories\ContraceptiveFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['category_id', 'code', 'name', 'brand', 'unit', 'min_stock', 'description'])]
class Contraceptive extends Model
{
    /** @use HasFactory<ContraceptiveFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'unit' => ContraceptiveUnit::class,
            'min_stock' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Category, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * @return HasMany<ContraceptiveBatch, $this>
     */
    public function batches(): HasMany
    {
        return $this->hasMany(ContraceptiveBatch::class);
    }

    /**
     * Add `total_stock` (all batches) and `usable_stock` (non-expired batches) aggregates.
     *
     * @param  Builder<Contraceptive>  $query
     */
    #[Scope]
    protected function withStockTotals(Builder $query): void
    {
        $query->withSum('batches as total_stock', 'current_qty')
            ->withSum(['batches as usable_stock' => function (Builder $batchQuery): void {
                $batchQuery->whereDate('expired_date', '>=', today());
            }], 'current_qty');
    }
}
