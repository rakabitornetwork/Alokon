<?php

namespace Database\Factories;

use App\Models\ContraceptiveBatch;
use App\Models\StockTransaction;
use App\Models\StockTransactionItem;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<StockTransactionItem>
 */
class StockTransactionItemFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'stock_transaction_id' => StockTransaction::factory(),
            'contraceptive_batch_id' => ContraceptiveBatch::factory(),
            'quantity' => fake()->numberBetween(1, 50),
            'notes' => null,
        ];
    }
}
