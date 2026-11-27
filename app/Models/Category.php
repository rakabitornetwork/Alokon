<?php

namespace App\Models;

use Database\Factories\CategoryFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

#[Fillable(['name', 'description'])]
class Category extends Model
{
    /** @use HasFactory<CategoryFactory> */
    use HasFactory;

    /**
     * @return HasMany<Contraceptive, $this>
     */
    public function contraceptives(): HasMany
    {
        return $this->hasMany(Contraceptive::class);
    }

    /**
     * @return HasManyThrough<ContraceptiveBatch, Contraceptive, $this>
     */
    public function batches(): HasManyThrough
    {
        return $this->hasManyThrough(ContraceptiveBatch::class, Contraceptive::class);
    }
}
