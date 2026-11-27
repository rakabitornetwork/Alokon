<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreStockInRequest;
use App\Services\FormOptions;
use App\Services\StockService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class StockInController extends Controller
{
    public function create(FormOptions $options): Response
    {
        return Inertia::render('Transactions/StockIn', [
            'contraceptives' => $options->contraceptives(),
        ]);
    }

    public function store(StoreStockInRequest $request, StockService $stockService): RedirectResponse
    {
        $transaction = $stockService->receive($request->user(), $request->validated());
        $this->toast("Penerimaan {$transaction->reference_number} berhasil disimpan.");

        return redirect()->route('transactions.show', $transaction);
    }
}
