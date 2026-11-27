<?php

namespace Database\Factories;

use App\Models\Contraceptive;
use App\Models\ContraceptiveBatch;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ContraceptiveBatch>
 */
class ContraceptiveBatchFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $quantity = fake()->numberBetween(50, 500);

        return [
            'contraceptive_id' => Contraceptive::factory(),
            'batch_number' => fake()->unique()->bothify('BN-??####'),
            'expired_date' => fake()->dateTimeBetween('+6 months', '+3 years')->format('Y-m-d'),
            'initial_qty' => $quantity,
            'current_qty' => $quantity,
            'unit_price' => fake()->randomFloat(2, 500, 50000),
        ];
    }

    /**
     * Indicate that the batch expires in the given number of days.
     */
    public function expiresInDays(int $days): static
    {
        return $this->state(fn (array $attributes) => [
            'expired_date' => today()->addDays($days)->toDateString(),
        ]);
    }

    /**
     * Indicate that the batch holds the given quantity.
     */
    public function withQuantity(int $quantity): static
    {
        return $this->state(fn (array $attributes) => [
            'initial_qty' => $quantity,
            'current_qty' => $quantity,
        ]);
    }
}
