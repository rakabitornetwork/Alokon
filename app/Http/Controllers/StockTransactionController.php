<?php

namespace App\Http\Controllers;

use App\Enums\TransactionType;
use App\Http\Resources\StockTransactionResource;
use App\Models\StockTransaction;
use App\Services\FormOptions;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class StockTransactionController extends Controller
{
    public function index(Request $request, FormOptions $options): Response
    {
        $validated = $request->validate([
            'type' => ['nullable', Rule::enum(TransactionType::class)],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
        ]);

        $search = $request->string('search')->trim()->value();
        $type = $validated['type'] ?? null;
        $dateFrom = $validated['date_from'] ?? null;
        $dateTo = $validated['date_to'] ?? null;

        $transactions = StockTransaction::query()
            ->with(['facility', 'user'])
            ->withCount('items')
            ->withSum('items', 'quantity')
            ->when($search !== '', fn (Builder $query) => $query->where(function (Builder $query) use ($search): void {
                $query->where('reference_number', 'like', "%{$search}%")
                    ->orWhere('document_number', 'like', "%{$search}%")
                    ->orWhere('source', 'like', "%{$search}%")
                    ->orWhereRelation('facility', 'name', 'like', "%{$search}%");
            }))
            ->when($type, fn (Builder $query) => $query->where('type', $type))
            ->when($dateFrom, fn (Builder $query) => $query->whereDate('transaction_date', '>=', $dateFrom))
            ->when($dateTo, fn (Builder $query) => $query->whereDate('transaction_date', '<=', $dateTo))
            ->latest('transaction_date')
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Transactions/Index', [
            'transactions' => StockTransactionResource::collection($transactions),
            'filters' => ['search' => $search, 'type' => $type, 'date_from' => $dateFrom, 'date_to' => $dateTo],
            'types' => $options->fromEnum(TransactionType::class),
        ]);
    }

    public function show(StockTransaction $transaction): Response
    {
        $transaction->load(['facility', 'user', 'items.batch.contraceptive']);

        return Inertia::render('Transactions/Show', [
            'transaction' => new StockTransactionResource($transaction),
        ]);
    }

    /**
     * Printable document: SBBK for distribution, BAP for disposal, receipt/opname report otherwise.
     */
    public function document(StockTransaction $transaction): HttpResponse
    {
        $transaction->load(['facility', 'user', 'items.batch.contraceptive']);

        $title = match ($transaction->type) {
            TransactionType::Out => 'Surat Bukti Barang Keluar (SBBK)',
            TransactionType::In => 'Bukti Penerimaan Barang',
            TransactionType::Adjustment => 'Berita Acara Stock Opname',
            TransactionType::Expired => 'Berita Acara Pemusnahan (BAP)',
        };

        return Pdf::loadView('pdf.transaction', [
            'transaction' => $transaction,
            'title' => $title,
        ])->setPaper('a4')->stream(str_replace('/', '-', $transaction->reference_number).'.pdf');
    }
}
