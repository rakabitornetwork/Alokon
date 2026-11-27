<?php

namespace Database\Factories;

use App\Enums\TransactionType;
use App\Models\StockTransaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<StockTransaction>
 */
class StockTransactionFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'reference_number' => fake()->unique()->bothify('BPB-######-####'),
            'type' => TransactionType::In,
            'source' => 'BKKBN Provinsi',
            'document_number' => fake()->bothify('SBBK/####/??'),
            'facility_id' => null,
            'user_id' => User::factory(),
            'transaction_date' => today()->toDateString(),
            'notes' => null,
        ];
    }
}
