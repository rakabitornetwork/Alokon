<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAdjustmentRequest;
use App\Services\StockService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class AdjustmentController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('Transactions/Adjustment');
    }

    public function store(StoreAdjustmentRequest $request, StockService $stockService): RedirectResponse
    {
        $transaction = $stockService->adjust($request->user(), $request->validated());
        $this->toast("Stock opname {$transaction->reference_number} berhasil disimpan.");

        return redirect()->route('transactions.show', $transaction);
    }
}
