<?php

namespace App\Services;

use App\Enums\TransactionType;
use App\Models\Category;
use App\Models\Contraceptive;
use App\Models\ContraceptiveBatch;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Read-only inventory reporting: stock cards, monthly mutation and dashboard aggregates.
 */
class InventoryReportService
{
    /**
     * SQL expression that converts an item quantity into its signed effect on stock.
     */
    private const string SIGNED_QUANTITY = "CASE WHEN stock_transactions.type IN ('out', 'expired') THEN -stock_transaction_items.quantity ELSE stock_transaction_items.quantity END";

    /**
     * Stock card (kartu stok) for one item, optionally narrowed to one batch.
     *
     * @return array{opening_balance: int, closing_balance: int, total_in: int, total_out: int, rows: list<array{date: string, reference_number: string, type: string, type_label: string, description: string, batch_number: string, expired_date: string, in: int, out: int, balance: int}>}
     */
    public function stockCard(Contraceptive $contraceptive, Carbon $from, Carbon $to, ?int $batchId = null): array
    {
        $baseQuery = fn (): Builder => $this->itemMovements()
            ->where('contraceptive_batches.contraceptive_id', $contraceptive->id)
            ->when($batchId, fn (Builder $query) => $query->where('contraceptive_batches.id', $batchId));

        $openingBalance = (int) $baseQuery()
            ->where('stock_transactions.transaction_date', '<', $from->toDateString())
            ->sum(DB::raw(self::SIGNED_QUANTITY));

        $movements = $baseQuery()
            ->leftJoin('facilities', 'facilities.id', '=', 'stock_transactions.facility_id')
            ->where('stock_transactions.transaction_date', '>=', $from->toDateString())
            ->where('stock_transactions.transaction_date', '<', $to->copy()->addDay()->toDateString())
            ->orderBy('stock_transactions.transaction_date')
            ->orderBy('stock_transactions.id')
            ->orderBy('stock_transaction_items.id')
            ->get([
                'stock_transactions.transaction_date',
                'stock_transactions.reference_number',
                'stock_transactions.type',
                'stock_transactions.source',
                'stock_transactions.notes',
                'facilities.name as facility_name',
                'contraceptive_batches.batch_number',
                'contraceptive_batches.expired_date',
                DB::raw(self::SIGNED_QUANTITY.' as signed_quantity'),
            ]);

        $balance = $openingBalance;
        $rows = [];

        foreach ($movements as $movement) {
            $signed = (int) $movement->signed_quantity;
            $balance += $signed;
            $type = TransactionType::from($movement->type);

            $rows[] = [
                'date' => Carbon::parse($movement->transaction_date)->toDateString(),
                'reference_number' => $movement->reference_number,
                'type' => $type->value,
                'type_label' => $type->label(),
                'description' => $movement->facility_name ?? $movement->source ?? $movement->notes ?? '-',
                'batch_number' => $movement->batch_number,
                'expired_date' => Carbon::parse($movement->expired_date)->toDateString(),
                'in' => max($signed, 0),
                'out' => max(-$signed, 0),
                'balance' => $balance,
            ];
        }

        return [
            'opening_balance' => $openingBalance,
            'closing_balance' => $balance,
            'total_in' => array_sum(array_column($rows, 'in')),
            'total_out' => array_sum(array_column($rows, 'out')),
            'rows' => $rows,
        ];
    }

    /**
     * Monthly logistics mutation report (saldo awal, masuk, keluar, rusak/ED, penyesuaian, saldo akhir).
     *
     * @return list<array{contraceptive_id: int, code: string, name: string, category: string, unit: string, opening: int, received: int, distributed: int, disposed: int, adjusted: int, closing: int}>
     */
    public function monthlyMutation(Carbon $month): array
    {
        $start = $month->copy()->startOfMonth()->toDateString();
        $end = $month->copy()->startOfMonth()->addMonth()->toDateString();
        $inPeriod = 'stock_transactions.transaction_date >= ? AND stock_transactions.transaction_date < ?';

        $totals = $this->itemMovements()
            ->where('stock_transactions.transaction_date', '<', $end)
            ->groupBy('contraceptive_batches.contraceptive_id')
            ->selectRaw('contraceptive_batches.contraceptive_id')
            ->selectRaw('SUM(CASE WHEN stock_transactions.transaction_date < ? THEN '.self::SIGNED_QUANTITY.' ELSE 0 END) as opening', [$start])
            ->selectRaw("SUM(CASE WHEN {$inPeriod} AND stock_transactions.type = 'in' THEN stock_transaction_items.quantity ELSE 0 END) as received", [$start, $end])
            ->selectRaw("SUM(CASE WHEN {$inPeriod} AND stock_transactions.type = 'out' THEN stock_transaction_items.quantity ELSE 0 END) as distributed", [$start, $end])
            ->selectRaw("SUM(CASE WHEN {$inPeriod} AND stock_transactions.type = 'expired' THEN stock_transaction_items.quantity ELSE 0 END) as disposed", [$start, $end])
            ->selectRaw("SUM(CASE WHEN {$inPeriod} AND stock_transactions.type = 'adjustment' THEN stock_transaction_items.quantity ELSE 0 END) as adjusted", [$start, $end])
            ->get()
            ->keyBy('contraceptive_id');

        return Contraceptive::query()
            ->with('category:id,name')
            ->orderBy('category_id')
            ->orderBy('name')
            ->get()
            ->map(function (Contraceptive $contraceptive) use ($totals): array {
                $row = $totals->get($contraceptive->id);
                $opening = (int) ($row->opening ?? 0);
                $received = (int) ($row->received ?? 0);
                $distributed = (int) ($row->distributed ?? 0);
                $disposed = (int) ($row->disposed ?? 0);
                $adjusted = (int) ($row->adjusted ?? 0);

                return [
                    'contraceptive_id' => $contraceptive->id,
                    'code' => $contraceptive->code,
                    'name' => $contraceptive->name,
                    'category' => $contraceptive->category->name,
                    'unit' => $contraceptive->unit->label(),
                    'opening' => $opening,
                    'received' => $received,
                    'distributed' => $distributed,
                    'disposed' => $disposed,
                    'adjusted' => $adjusted,
                    'closing' => $opening + $received - $distributed - $disposed + $adjusted,
                ];
            })
            ->values()
            ->all();
    }

    /**
     * Received vs distributed totals for each of the last N months, oldest first.
     *
     * @return list<array{month: string, label: string, in: int, out: int, disposed: int}>
     */
    public function monthlyFlow(int $months = 12): array
    {
        $start = today()->startOfMonth()->subMonths($months - 1);

        $daily = $this->itemMovements()
            ->where('stock_transactions.transaction_date', '>=', $start->toDateString())
            ->whereIn('stock_transactions.type', [TransactionType::In->value, TransactionType::Out->value, TransactionType::Expired->value])
            ->groupBy('stock_transactions.transaction_date', 'stock_transactions.type')
            ->get([
                'stock_transactions.transaction_date',
                'stock_transactions.type',
                DB::raw('SUM(stock_transaction_items.quantity) as total'),
            ]);

        $byMonth = $daily->groupBy(fn (object $row): string => Carbon::parse($row->transaction_date)->format('Y-m'));

        return collect(range(0, $months - 1))
            ->map(function (int $offset) use ($start, $byMonth): array {
                $month = $start->copy()->addMonths($offset);
                $rows = $byMonth->get($month->format('Y-m'), collect());

                return [
                    'month' => $month->format('Y-m'),
                    'label' => $month->translatedFormat('M Y'),
                    'in' => (int) $rows->where('type', TransactionType::In->value)->sum('total'),
                    'out' => (int) $rows->where('type', TransactionType::Out->value)->sum('total'),
                    'disposed' => (int) $rows->where('type', TransactionType::Expired->value)->sum('total'),
                ];
            })
            ->all();
    }

    /**
     * Total usable stock grouped by category.
     *
     * @return list<array{id: int, name: string, total_stock: int, item_count: int}>
     */
    public function stockByCategory(): array
    {
        return Category::query()
            ->withCount('contraceptives as item_count')
            ->withSum(['batches as total_stock' => function ($query): void {
                $query->whereDate('contraceptive_batches.expired_date', '>=', today());
            }], 'contraceptive_batches.current_qty')
            ->orderBy('name')
            ->get()
            ->map(fn (Category $category): array => [
                'id' => $category->id,
                'name' => $category->name,
                'total_stock' => (int) $category->total_stock,
                'item_count' => (int) $category->item_count,
            ])
            ->all();
    }

    /**
     * Batches holding stock that expire within the given window, plus already-expired ones.
     *
     * @return Collection<int, ContraceptiveBatch>
     */
    public function expiringBatches(int $days = 90): Collection
    {
        return ContraceptiveBatch::query()
            ->with('contraceptive')
            ->inStock()
            ->whereDate('expired_date', '<=', today()->addDays($days))
            ->orderBy('expired_date')
            ->get();
    }

    /**
     * Items whose usable stock has fallen below their minimum stock level.
     *
     * @return Collection<int, Contraceptive>
     */
    public function lowStockItems(): Collection
    {
        return Contraceptive::query()
            ->with('category:id,name')
            ->withStockTotals()
            ->orderBy('name')
            ->get()
            ->filter(fn (Contraceptive $contraceptive): bool => (int) $contraceptive->usable_stock < $contraceptive->min_stock)
            ->values();
    }

    /**
     * Base query joining transaction items with their batch and transaction header.
     */
    private function itemMovements(): Builder
    {
        return DB::table('stock_transaction_items')
            ->join('stock_transactions', 'stock_transactions.id', '=', 'stock_transaction_items.stock_transaction_id')
            ->join('contraceptive_batches', 'contraceptive_batches.id', '=', 'stock_transaction_items.contraceptive_batch_id');
    }
}
