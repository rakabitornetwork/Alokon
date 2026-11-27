<?php

namespace App\Http\Controllers;

use App\Http\Resources\ContraceptiveBatchResource;
use App\Models\ContraceptiveBatch;
use App\Services\FormOptions;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BatchController extends Controller
{
    public function index(Request $request, FormOptions $options): Response
    {
        $validated = $request->validate([
            'status' => ['nullable', 'in:in_stock,expiring,expired,empty'],
        ]);

        $search = $request->string('search')->trim()->value();
        $contraceptiveId = $request->integer('contraceptive_id') ?: null;
        $status = $validated['status'] ?? 'in_stock';

        $batches = ContraceptiveBatch::query()
            ->with('contraceptive')
            ->when($search !== '', fn (Builder $query) => $query->where(function (Builder $query) use ($search): void {
                $query->where('batch_number', 'like', "%{$search}%")
                    ->orWhereRelation('contraceptive', 'name', 'like', "%{$search}%");
            }))
            ->when($contraceptiveId, fn (Builder $query) => $query->where('contraceptive_id', $contraceptiveId))
            ->when($status === 'in_stock', fn (Builder $query) => $query->inStock())
            ->when($status === 'expiring', fn (Builder $query) => $query->inStock()
                ->whereDate('expired_date', '>=', today())
                ->whereDate('expired_date', '<=', today()->addDays(90)))
            ->when($status === 'expired', fn (Builder $query) => $query->inStock()->whereDate('expired_date', '<', today()))
            ->when($status === 'empty', fn (Builder $query) => $query->where('current_qty', 0))
            ->orderBy('expired_date')
            ->orderBy('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Batches/Index', [
            'batches' => ContraceptiveBatchResource::collection($batches),
            'filters' => ['search' => $search, 'contraceptive_id' => $contraceptiveId, 'status' => $status],
            'contraceptives' => $options->contraceptives(),
        ]);
    }

    /**
     * In-stock batches (including expired ones) for opname and disposal forms.
     */
    public function lookup(Request $request): JsonResponse
    {
        $search = $request->string('search')->trim()->value();

        $batches = ContraceptiveBatch::query()
            ->with('contraceptive')
            ->when(! $request->boolean('include_empty'), fn (Builder $query) => $query->inStock())
            ->when($request->boolean('expired_only'), fn (Builder $query) => $query->whereDate('expired_date', '<', today()))
            ->when($request->integer('contraceptive_id'), fn (Builder $query, int $id) => $query->where('contraceptive_id', $id))
            ->when($search !== '', fn (Builder $query) => $query->where(function (Builder $query) use ($search): void {
                $query->where('batch_number', 'like', "%{$search}%")
                    ->orWhereRelation('contraceptive', 'name', 'like', "%{$search}%");
            }))
            ->orderBy('expired_date')
            ->limit(50)
            ->get();

        return response()->json(ContraceptiveBatchResource::collection($batches));
    }
}
