<?php

namespace Tests\Feature\Http\Controllers;

use App\Models\ContraceptiveBatch;
use App\Models\User;
use App\Services\StockService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class ReportControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_mutation_report_renders_rows_for_selected_month(): void
    {
        $user = User::factory()->create();
        $batch = ContraceptiveBatch::factory()->withQuantity(10)->create();
        app(StockService::class)->dispose($user, [
            'transaction_date' => '2026-06-10',
            'items' => [['contraceptive_batch_id' => $batch->id, 'quantity' => 3]],
        ]);

        $this->actingAs($user)
            ->get(route('reports.mutation', ['month' => '2026-06']))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Reports/Mutation')
                ->where('filters.month', '2026-06')
                ->where('rows.0.disposed', 3));
    }

    public function test_mutation_export_downloads_csv(): void
    {
        $batch = ContraceptiveBatch::factory()->create();

        $response = $this->actingAs(User::factory()->create())
            ->get(route('reports.mutation.export', ['month' => '2026-06', 'format' => 'csv']));

        $response->assertOk()->assertDownload('laporan-mutasi-alokon-2026-06.csv');
        $this->assertStringContainsString($batch->contraceptive->code, $response->streamedContent());
    }

    public function test_mutation_export_renders_pdf(): void
    {
        ContraceptiveBatch::factory()->create();

        $this->actingAs(User::factory()->create())
            ->get(route('reports.mutation.export', ['month' => '2026-06', 'format' => 'pdf']))
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf');
    }

    public function test_stock_card_export_requires_an_item(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('reports.stock-card.export'))
            ->assertSessionHasErrors('contraceptive_id');
    }

    public function test_invalid_month_is_rejected(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('reports.mutation', ['month' => '2026-13-01']))
            ->assertSessionHasErrors('month');
    }
}
