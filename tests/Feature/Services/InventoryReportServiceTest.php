<?php

namespace Tests\Feature\Services;

use App\Models\Contraceptive;
use App\Models\ContraceptiveBatch;
use App\Models\Facility;
use App\Models\User;
use App\Services\InventoryReportService;
use App\Services\StockService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class InventoryReportServiceTest extends TestCase
{
    use RefreshDatabase;

    private Contraceptive $contraceptive;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo(Carbon::parse('2026-11-20'));

        $stockService = app(StockService::class);
        $user = User::factory()->create();
        $facilityId = Facility::factory()->create()->id;
        $this->contraceptive = Contraceptive::factory()->create();

        $stockService->receive($user, [
            'transaction_date' => '2026-10-05',
            'source' => 'BKKBN',
            'items' => [['contraceptive_id' => $this->contraceptive->id, 'batch_number' => 'A', 'expired_date' => '2028-01-01', 'quantity' => 100]],
        ]);
        $stockService->distribute($user, [
            'facility_id' => $facilityId,
            'transaction_date' => '2026-10-20',
            'items' => [['contraceptive_id' => $this->contraceptive->id, 'quantity' => 30]],
        ]);
        $stockService->receive($user, [
            'transaction_date' => '2026-11-01',
            'source' => 'BKKBN',
            'items' => [['contraceptive_id' => $this->contraceptive->id, 'batch_number' => 'B', 'expired_date' => '2029-01-01', 'quantity' => 50]],
        ]);
        $stockService->distribute($user, [
            'facility_id' => $facilityId,
            'transaction_date' => '2026-11-30',
            'items' => [['contraceptive_id' => $this->contraceptive->id, 'quantity' => 20]],
        ]);

        $batchA = ContraceptiveBatch::query()->where('batch_number', 'A')->sole();
        $stockService->dispose($user, [
            'transaction_date' => '2026-11-15',
            'items' => [['contraceptive_batch_id' => $batchA->id, 'quantity' => 5]],
        ]);
        $stockService->adjust($user, [
            'transaction_date' => '2026-11-16',
            'notes' => 'Opname',
            'items' => [['contraceptive_batch_id' => $batchA->id, 'physical_qty' => $batchA->fresh()->current_qty - 2]],
        ]);
    }

    public function test_monthly_mutation_balances_opening_movements_and_closing(): void
    {
        $row = collect(app(InventoryReportService::class)->monthlyMutation(Carbon::parse('2026-11-01')))
            ->firstWhere('contraceptive_id', $this->contraceptive->id);

        $this->assertSame(70, $row['opening']);
        $this->assertSame(50, $row['received']);
        $this->assertSame(20, $row['distributed']);
        $this->assertSame(5, $row['disposed']);
        $this->assertSame(-2, $row['adjusted']);
        $this->assertSame(93, $row['closing']);
    }

    public function test_monthly_mutation_includes_transactions_on_last_day_of_month(): void
    {
        $row = collect(app(InventoryReportService::class)->monthlyMutation(Carbon::parse('2026-11-01')))
            ->firstWhere('contraceptive_id', $this->contraceptive->id);

        $this->assertSame(20, $row['distributed']);
    }

    public function test_stock_card_tracks_running_balance_within_period(): void
    {
        $report = app(InventoryReportService::class)->stockCard($this->contraceptive, Carbon::parse('2026-11-01'), Carbon::parse('2026-11-30'));

        $this->assertSame(70, $report['opening_balance']);
        $this->assertSame([120, 115, 113, 93], array_column($report['rows'], 'balance'));
        $this->assertSame(50, $report['total_in']);
        $this->assertSame(27, $report['total_out']);
        $this->assertSame(93, $report['closing_balance']);
    }

    public function test_stock_card_can_be_narrowed_to_one_batch(): void
    {
        $batchB = ContraceptiveBatch::query()->where('batch_number', 'B')->sole();

        $report = app(InventoryReportService::class)->stockCard($this->contraceptive, Carbon::parse('2026-11-01'), Carbon::parse('2026-11-30'), $batchB->id);

        $this->assertSame(0, $report['opening_balance']);
        $this->assertSame(['B'], array_values(array_unique(array_column($report['rows'], 'batch_number'))));
    }

    public function test_low_stock_ignores_expired_batches(): void
    {
        $item = Contraceptive::factory()->create(['min_stock' => 10]);
        ContraceptiveBatch::factory()->for($item)->withQuantity(500)->expiresInDays(-1)->create();
        ContraceptiveBatch::factory()->for($item)->withQuantity(4)->expiresInDays(100)->create();

        $lowStockIds = app(InventoryReportService::class)->lowStockItems()->pluck('id');

        $this->assertContains($item->id, $lowStockIds);
    }
}
