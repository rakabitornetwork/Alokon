<?php

namespace Tests\Feature\Services;

use App\Enums\TransactionType;
use App\Models\Contraceptive;
use App\Models\ContraceptiveBatch;
use App\Models\Facility;
use App\Models\StockTransaction;
use App\Models\User;
use App\Services\StockService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class StockServiceTest extends TestCase
{
    use RefreshDatabase;

    private StockService $stockService;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->stockService = app(StockService::class);
        $this->user = User::factory()->create();
    }

    public function test_distribution_consumes_earliest_expiring_batch_first(): void
    {
        $contraceptive = Contraceptive::factory()->create();
        $later = ContraceptiveBatch::factory()->for($contraceptive)->withQuantity(100)->expiresInDays(400)->create();
        $sooner = ContraceptiveBatch::factory()->for($contraceptive)->withQuantity(30)->expiresInDays(40)->create();

        $transaction = $this->stockService->distribute($this->user, [
            'facility_id' => Facility::factory()->create()->id,
            'transaction_date' => today()->toDateString(),
            'items' => [['contraceptive_id' => $contraceptive->id, 'quantity' => 50]],
        ]);

        $this->assertSame(0, $sooner->fresh()->current_qty);
        $this->assertSame(80, $later->fresh()->current_qty);
        $this->assertSame(
            [$sooner->id => 30, $later->id => 20],
            $transaction->items->pluck('quantity', 'contraceptive_batch_id')->all(),
        );
        $this->assertSame(TransactionType::Out, $transaction->type);
        $this->assertStringStartsWith('SBBK/', $transaction->reference_number);
    }

    public function test_distribution_never_uses_expired_batches(): void
    {
        $contraceptive = Contraceptive::factory()->create();
        $expired = ContraceptiveBatch::factory()->for($contraceptive)->withQuantity(100)->expiresInDays(-1)->create();
        $valid = ContraceptiveBatch::factory()->for($contraceptive)->withQuantity(20)->expiresInDays(200)->create();

        $this->stockService->distribute($this->user, [
            'facility_id' => Facility::factory()->create()->id,
            'transaction_date' => today()->toDateString(),
            'items' => [['contraceptive_id' => $contraceptive->id, 'quantity' => 20]],
        ]);

        $this->assertSame(100, $expired->fresh()->current_qty);
        $this->assertSame(0, $valid->fresh()->current_qty);
    }

    public function test_distribution_exceeding_usable_stock_is_rejected_without_changing_anything(): void
    {
        $plentiful = Contraceptive::factory()->create();
        $plentifulBatch = ContraceptiveBatch::factory()->for($plentiful)->withQuantity(100)->expiresInDays(200)->create();
        $scarce = Contraceptive::factory()->create(['name' => 'Implan 1 Batang']);
        ContraceptiveBatch::factory()->for($scarce)->withQuantity(5)->expiresInDays(200)->create();

        try {
            $this->stockService->distribute($this->user, [
                'facility_id' => Facility::factory()->create()->id,
                'transaction_date' => today()->toDateString(),
                'items' => [
                    ['contraceptive_id' => $plentiful->id, 'quantity' => 10],
                    ['contraceptive_id' => $scarce->id, 'quantity' => 6],
                ],
            ]);

            $this->fail('Expected the distribution to be rejected.');
        } catch (ValidationException $exception) {
            $this->assertSame(
                ['items.1.quantity' => ['Stok Implan 1 Batang tidak mencukupi. Tersedia 5 (belum kedaluwarsa), diminta 6.']],
                $exception->errors(),
            );
        }

        $this->assertSame(100, $plentifulBatch->fresh()->current_qty);
        $this->assertDatabaseCount('stock_transactions', 0);
    }

    public function test_duplicate_lines_for_the_same_item_are_checked_against_combined_quantity(): void
    {
        $contraceptive = Contraceptive::factory()->create();
        ContraceptiveBatch::factory()->for($contraceptive)->withQuantity(10)->expiresInDays(200)->create();

        $this->expectException(ValidationException::class);

        $this->stockService->distribute($this->user, [
            'facility_id' => Facility::factory()->create()->id,
            'transaction_date' => today()->toDateString(),
            'items' => [
                ['contraceptive_id' => $contraceptive->id, 'quantity' => 6],
                ['contraceptive_id' => $contraceptive->id, 'quantity' => 6],
            ],
        ]);
    }

    public function test_receipt_creates_new_batch_and_tops_up_existing_batch(): void
    {
        $contraceptive = Contraceptive::factory()->create();
        $existing = ContraceptiveBatch::factory()->for($contraceptive)->withQuantity(10)->create([
            'batch_number' => 'BN-001',
            'expired_date' => '2028-01-31',
        ]);

        $this->stockService->receive($this->user, [
            'transaction_date' => today()->toDateString(),
            'source' => 'BKKBN Provinsi',
            'items' => [
                ['contraceptive_id' => $contraceptive->id, 'batch_number' => 'BN-001', 'expired_date' => '2028-01-31', 'quantity' => 15],
                ['contraceptive_id' => $contraceptive->id, 'batch_number' => 'BN-002', 'expired_date' => '2029-06-30', 'quantity' => 40],
            ],
        ]);

        $existing->refresh();
        $this->assertSame(25, $existing->initial_qty);
        $this->assertSame(25, $existing->current_qty);
        $this->assertDatabaseHas('contraceptive_batches', [
            'contraceptive_id' => $contraceptive->id,
            'batch_number' => 'BN-002',
            'current_qty' => 40,
        ]);
    }

    public function test_receipt_rejects_existing_batch_number_with_different_expiry_date(): void
    {
        $contraceptive = Contraceptive::factory()->create();
        ContraceptiveBatch::factory()->for($contraceptive)->withQuantity(10)->create([
            'batch_number' => 'BN-001',
            'expired_date' => '2028-01-31',
        ]);

        try {
            $this->stockService->receive($this->user, [
                'transaction_date' => today()->toDateString(),
                'source' => 'BKKBN Provinsi',
                'items' => [['contraceptive_id' => $contraceptive->id, 'batch_number' => 'BN-001', 'expired_date' => '2028-02-01', 'quantity' => 5]],
            ]);

            $this->fail('Expected the receipt to be rejected.');
        } catch (ValidationException $exception) {
            $this->assertSame(['items.0.expired_date' => ['Batch BN-001 sudah terdaftar dengan tanggal kedaluwarsa 31/01/2028.']], $exception->errors());
        }

        $this->assertDatabaseCount('stock_transactions', 0);
    }

    public function test_opname_sets_physical_quantity_and_records_signed_difference(): void
    {
        $batch = ContraceptiveBatch::factory()->withQuantity(50)->create();

        $transaction = $this->stockService->adjust($this->user, [
            'transaction_date' => today()->toDateString(),
            'notes' => 'Opname bulanan',
            'items' => [['contraceptive_batch_id' => $batch->id, 'physical_qty' => 46]],
        ]);

        $this->assertSame(46, $batch->fresh()->current_qty);
        $this->assertSame(-4, $transaction->items->sole()->quantity);
    }

    public function test_opname_without_any_difference_is_rejected(): void
    {
        $batch = ContraceptiveBatch::factory()->withQuantity(50)->create();

        $this->expectException(ValidationException::class);

        $this->stockService->adjust($this->user, [
            'transaction_date' => today()->toDateString(),
            'notes' => 'Opname bulanan',
            'items' => [['contraceptive_batch_id' => $batch->id, 'physical_qty' => 50]],
        ]);
    }

    public function test_disposal_cannot_exceed_batch_stock(): void
    {
        $batch = ContraceptiveBatch::factory()->withQuantity(8)->expiresInDays(-5)->create(['batch_number' => 'ED-01']);

        try {
            $this->stockService->dispose($this->user, [
                'transaction_date' => today()->toDateString(),
                'document_number' => 'BAP/001',
                'items' => [['contraceptive_batch_id' => $batch->id, 'quantity' => 9]],
            ]);

            $this->fail('Expected the disposal to be rejected.');
        } catch (ValidationException $exception) {
            $this->assertSame(['items.0.quantity' => ['Jumlah melebihi stok batch ED-01 (tersisa 8).']], $exception->errors());
        }

        $this->assertSame(8, $batch->fresh()->current_qty);
    }

    public function test_reference_numbers_are_sequential_per_type_and_month(): void
    {
        $batch = ContraceptiveBatch::factory()->withQuantity(100)->create();
        $dispose = fn (): StockTransaction => $this->stockService->dispose($this->user, [
            'transaction_date' => '2026-03-15',
            'items' => [['contraceptive_batch_id' => $batch->id, 'quantity' => 1]],
        ]);

        $this->assertSame('BAP/202603/0001', $dispose()->reference_number);
        $this->assertSame('BAP/202603/0002', $dispose()->reference_number);
    }

    public function test_fefo_suggestion_reports_shortage_without_changing_stock(): void
    {
        $contraceptive = Contraceptive::factory()->create();
        $batch = ContraceptiveBatch::factory()->for($contraceptive)->withQuantity(12)->expiresInDays(30)->create();

        $plan = $this->stockService->suggestFefo($contraceptive->id, 20);

        $this->assertSame(12, $plan['available']);
        $this->assertSame(8, $plan['shortage']);
        $this->assertSame(12, $plan['allocations'][0]['quantity']);
        $this->assertSame(12, $batch->fresh()->current_qty);
    }
}
