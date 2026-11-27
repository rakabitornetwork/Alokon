<?php

namespace Tests\Feature\Http\Controllers;

use App\Models\Contraceptive;
use App\Models\ContraceptiveBatch;
use App\Models\Facility;
use App\Models\StockTransaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StockOutControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_distribution_redirects_to_transaction_and_deducts_stock(): void
    {
        $user = User::factory()->create();
        $facility = Facility::factory()->create();
        $batch = ContraceptiveBatch::factory()->withQuantity(40)->expiresInDays(120)->create();

        $response = $this->actingAs($user)->post(route('stock-out.store'), [
            'facility_id' => $facility->id,
            'transaction_date' => today()->toDateString(),
            'items' => [['contraceptive_id' => $batch->contraceptive_id, 'quantity' => 15]],
        ]);

        $transaction = StockTransaction::query()->sole();
        $response->assertRedirect(route('transactions.show', $transaction));
        $this->assertSame($facility->id, $transaction->facility_id);
        $this->assertSame($user->id, $transaction->user_id);
        $this->assertSame(25, $batch->fresh()->current_qty);
    }

    public function test_insufficient_stock_returns_validation_error_on_the_line(): void
    {
        $batch = ContraceptiveBatch::factory()->withQuantity(5)->expiresInDays(120)->create();

        $this->actingAs(User::factory()->create())
            ->post(route('stock-out.store'), [
                'facility_id' => Facility::factory()->create()->id,
                'transaction_date' => today()->toDateString(),
                'items' => [['contraceptive_id' => $batch->contraceptive_id, 'quantity' => 6]],
            ])
            ->assertSessionHasErrors('items.0.quantity');

        $this->assertSame(5, $batch->fresh()->current_qty);
    }

    public function test_missing_fields_are_rejected(): void
    {
        $this->actingAs(User::factory()->create())
            ->post(route('stock-out.store'), [])
            ->assertSessionHasErrors(['facility_id', 'transaction_date', 'items']);
    }

    public function test_future_transaction_date_is_rejected(): void
    {
        $batch = ContraceptiveBatch::factory()->withQuantity(5)->create();

        $this->actingAs(User::factory()->create())
            ->post(route('stock-out.store'), [
                'facility_id' => Facility::factory()->create()->id,
                'transaction_date' => today()->addDay()->toDateString(),
                'items' => [['contraceptive_id' => $batch->contraceptive_id, 'quantity' => 1]],
            ])
            ->assertSessionHasErrors('transaction_date');
    }

    public function test_preview_returns_fefo_allocation_as_json(): void
    {
        $contraceptive = Contraceptive::factory()->create();
        $first = ContraceptiveBatch::factory()->for($contraceptive)->withQuantity(10)->expiresInDays(20)->create();
        ContraceptiveBatch::factory()->for($contraceptive)->withQuantity(10)->expiresInDays(300)->create();

        $this->actingAs(User::factory()->create())
            ->getJson(route('stock-out.preview', ['contraceptive_id' => $contraceptive->id, 'quantity' => 15]))
            ->assertOk()
            ->assertJsonPath('available', 20)
            ->assertJsonPath('shortage', 0)
            ->assertJsonPath('allocations.0.batch.id', $first->id)
            ->assertJsonPath('allocations.0.quantity', 10)
            ->assertJsonPath('allocations.1.quantity', 5);
    }

    public function test_guest_cannot_distribute(): void
    {
        $this->post(route('stock-out.store'), [])->assertRedirect(route('login'));
    }
}
