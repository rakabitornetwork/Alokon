<?php

namespace Database\Factories;

use App\Enums\ContraceptiveUnit;
use App\Models\Category;
use App\Models\Contraceptive;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Contraceptive>
 */
class ContraceptiveFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'category_id' => Category::factory(),
            'code' => fake()->unique()->bothify('ALK-####'),
            'name' => fake()->words(3, true),
            'brand' => fake()->company(),
            'unit' => fake()->randomElement(ContraceptiveUnit::cases()),
            'min_stock' => fake()->numberBetween(10, 100),
            'description' => fake()->sentence(),
        ];
    }
}
