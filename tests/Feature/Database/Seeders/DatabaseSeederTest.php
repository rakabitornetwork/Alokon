<?php

namespace Tests\Feature\Database\Seeders;

use App\Enums\UserRole;
use App\Models\ContraceptiveBatch;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class DatabaseSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeder_creates_default_super_admin(): void
    {
        $this->seed(DatabaseSeeder::class);

        $admin = User::query()->where('email', 'cimet@mampir.my.id')->sole();

        $this->assertSame(UserRole::Admin, $admin->role);
        $this->assertTrue(Hash::check('gantengmax', $admin->password));
    }

    public function test_seeded_stock_never_goes_negative(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->assertDatabaseHas('stock_transactions', ['type' => 'out']);
        $this->assertSame(0, ContraceptiveBatch::query()->where('current_qty', '<', 0)->count());
    }
}
