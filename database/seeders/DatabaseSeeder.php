<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'cimet@mampir.my.id'],
            [
                'name' => 'Super Admin',
                'password' => Hash::make('gantengmax'),
                'role' => UserRole::Admin,
                'email_verified_at' => now(),
            ],
        );

        User::updateOrCreate(
            ['email' => 'petugas@alokon.test'],
            [
                'name' => 'Petugas Gudang',
                'password' => Hash::make('password'),
                'role' => UserRole::Staff,
                'email_verified_at' => now(),
            ],
        );

        $this->call([
            CategorySeeder::class,
            ContraceptiveSeeder::class,
            FacilitySeeder::class,
            StockTransactionSeeder::class,
        ]);
    }
}
