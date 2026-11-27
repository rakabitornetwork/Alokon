<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreStockOutRequest;
use App\Http\Resources\ContraceptiveBatchResource;
use App\Services\FormOptions;
use App\Services\StockService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StockOutController extends Controller
{
    public function create(FormOptions $options): Response
    {
        return Inertia::render('Transactions/StockOut', [
            'contraceptives' => $options->contraceptives(),
            'facilities' => $options->facilities(),
        ]);
    }

    public function store(StoreStockOutRequest $request, StockService $stockService): RedirectResponse
    {
        $transaction = $stockService->distribute($request->user(), $request->validated());
        $this->toast("Distribusi {$transaction->reference_number} berhasil disimpan (FEFO).");

        return redirect()->route('transactions.show', $transaction);
    }

    /**
     * Suggest which batches would be consumed for a requested quantity (FEFO).
     */
    public function preview(Request $request, StockService $stockService): JsonResponse
    {
        $validated = $request->validate([
            'contraceptive_id' => ['required', 'integer', Rule::exists('contraceptives', 'id')],
            'quantity' => ['required', 'integer', 'min:1', 'max:10000000'],
        ]);

        $plan = $stockService->suggestFefo((int) $validated['contraceptive_id'], (int) $validated['quantity']);

        return response()->json([
            'available' => $plan['available'],
            'shortage' => $plan['shortage'],
            'allocations' => array_map(fn (array $allocation): array => [
                'batch' => new ContraceptiveBatchResource($allocation['batch']),
                'quantity' => $allocation['quantity'],
            ], $plan['allocations']),
        ]);
    }
}
