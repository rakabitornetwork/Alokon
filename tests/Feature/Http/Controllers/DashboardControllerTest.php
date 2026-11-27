<?php

namespace Tests\Feature\Http\Controllers;

use App\Models\Contraceptive;
use App\Models\ContraceptiveBatch;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class DashboardControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_lists_expiring_batches_and_low_stock_items(): void
    {
        $lowItem = Contraceptive::factory()->create(['min_stock' => 100]);
        $expiring = ContraceptiveBatch::factory()->for($lowItem)->withQuantity(10)->expiresInDays(25)->create();
        $wellStocked = Contraceptive::factory()->create(['min_stock' => 5]);
        ContraceptiveBatch::factory()->for($wellStocked)->withQuantity(10)->expiresInDays(400)->create();

        $this->actingAs(User::factory()->create())
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Dashboard')
                ->has('expiring', 1)
                ->where('expiring.0.id', $expiring->id)
                ->has('lowStock', 1)
                ->where('lowStock.0.id', $lowItem->id)
                ->has('monthlyFlow', 12)
                ->where('alerts.expiring', 1));
    }
}
