<?php

namespace Database\Factories;

use App\Enums\FacilityType;
use App\Models\Facility;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Facility>
 */
class FacilityFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'code' => fake()->unique()->bothify('FKS-###'),
            'name' => 'Puskesmas '.fake()->city(),
            'type' => fake()->randomElement(FacilityType::cases()),
            'address' => fake()->address(),
            'pic_name' => fake()->name(),
            'phone' => fake()->numerify('08##########'),
        ];
    }
}
