<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDisposalRequest;
use App\Services\StockService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class DisposalController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('Transactions/Disposal');
    }

    public function store(StoreDisposalRequest $request, StockService $stockService): RedirectResponse
    {
        $transaction = $stockService->dispose($request->user(), $request->validated());
        $this->toast("Pemusnahan {$transaction->reference_number} berhasil dicatat.");

        return redirect()->route('transactions.show', $transaction);
    }
}
