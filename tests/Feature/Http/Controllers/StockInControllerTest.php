<?php

namespace Tests\Feature\Http\Controllers;

use App\Models\Contraceptive;
use App\Models\StockTransaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StockInControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_receipt_creates_batch_and_transaction(): void
    {
        $contraceptive = Contraceptive::factory()->create();

        $response = $this->actingAs(User::factory()->create())->post(route('stock-in.store'), [
            'transaction_date' => today()->toDateString(),
            'source' => 'Perwakilan BKKBN Provinsi',
            'document_number' => 'SBBK/77/BKKBN',
            'items' => [[
                'contraceptive_id' => $contraceptive->id,
                'batch_number' => 'DMPA-2611',
                'expired_date' => today()->addYears(2)->toDateString(),
                'quantity' => 250,
                'unit_price' => 4500,
            ]],
        ]);

        $transaction = StockTransaction::query()->sole();
        $response->assertRedirect(route('transactions.show', $transaction));
        $this->assertSame('SBBK/77/BKKBN', $transaction->document_number);
        $this->assertDatabaseHas('contraceptive_batches', [
            'contraceptive_id' => $contraceptive->id,
            'batch_number' => 'DMPA-2611',
            'current_qty' => 250,
        ]);
    }

    public function test_expiry_date_must_be_after_receipt_date(): void
    {
        $contraceptive = Contraceptive::factory()->create();

        $this->actingAs(User::factory()->create())
            ->post(route('stock-in.store'), [
                'transaction_date' => today()->toDateString(),
                'source' => 'BKKBN',
                'document_number' => 'SBBK/1',
                'items' => [[
                    'contraceptive_id' => $contraceptive->id,
                    'batch_number' => 'OLD-1',
                    'expired_date' => today()->subDay()->toDateString(),
                    'quantity' => 10,
                ]],
            ])
            ->assertSessionHasErrors('items.0.expired_date');

        $this->assertDatabaseCount('contraceptive_batches', 0);
    }
}
