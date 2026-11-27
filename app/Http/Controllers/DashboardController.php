<?php

namespace App\Http\Controllers;

use App\Http\Resources\ContraceptiveBatchResource;
use App\Http\Resources\ContraceptiveResource;
use App\Http\Resources\StockTransactionResource;
use App\Models\Contraceptive;
use App\Models\ContraceptiveBatch;
use App\Models\Facility;
use App\Models\StockTransaction;
use App\Services\InventoryReportService;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(InventoryReportService $reports): Response
    {
        $expiringBatches = $reports->expiringBatches(90);

        return Inertia::render('Dashboard', [
            'summary' => [
                'items' => Contraceptive::query()->count(),
                'facilities' => Facility::query()->count(),
                'active_batches' => ContraceptiveBatch::query()->inStock()->count(),
                'distributed_this_month' => (int) StockTransaction::query()
                    ->join('stock_transaction_items', 'stock_transaction_items.stock_transaction_id', '=', 'stock_transactions.id')
                    ->where('stock_transactions.type', 'out')
                    ->where('stock_transactions.transaction_date', '>=', today()->startOfMonth()->toDateString())
                    ->sum('stock_transaction_items.quantity'),
            ],
            'stockByCategory' => $reports->stockByCategory(),
            'monthlyFlow' => $reports->monthlyFlow(12),
            'expiring' => ContraceptiveBatchResource::collection($expiringBatches),
            'lowStock' => ContraceptiveResource::collection($reports->lowStockItems()),
            'recentTransactions' => StockTransactionResource::collection(
                StockTransaction::query()
                    ->with('facility')
                    ->withSum('items', 'quantity')
                    ->latest('transaction_date')
                    ->latest('id')
                    ->limit(6)
                    ->get(),
            ),
        ]);
    }
}
