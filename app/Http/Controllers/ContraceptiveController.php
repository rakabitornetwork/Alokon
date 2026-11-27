<?php

namespace App\Http\Controllers;

use App\Enums\ContraceptiveUnit;
use App\Http\Requests\ContraceptiveRequest;
use App\Http\Resources\ContraceptiveResource;
use App\Models\Contraceptive;
use App\Services\FormOptions;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ContraceptiveController extends Controller
{
    public function index(Request $request, FormOptions $options): Response
    {
        $search = $request->string('search')->trim()->value();
        $categoryId = $request->integer('category_id') ?: null;
        $lowStockOnly = $request->boolean('low_stock');

        $contraceptives = Contraceptive::query()
            ->with('category')
            ->withStockTotals()
            ->when($search !== '', fn (Builder $query) => $query->where(function (Builder $query) use ($search): void {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%")
                    ->orWhere('brand', 'like', "%{$search}%");
            }))
            ->when($categoryId, fn (Builder $query) => $query->where('category_id', $categoryId))
            ->when($lowStockOnly, fn (Builder $query) => $query->whereRaw(
                'min_stock > (SELECT COALESCE(SUM(current_qty), 0) FROM contraceptive_batches WHERE contraceptive_batches.contraceptive_id = contraceptives.id AND contraceptive_batches.expired_date >= ?)',
                [today()->toDateString()],
            ))
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Contraceptives/Index', [
            'contraceptives' => ContraceptiveResource::collection($contraceptives),
            'filters' => ['search' => $search, 'category_id' => $categoryId, 'low_stock' => $lowStockOnly],
            'categories' => $options->categories(),
            'units' => $options->fromEnum(ContraceptiveUnit::class),
        ]);
    }

    public function store(ContraceptiveRequest $request): RedirectResponse
    {
        Contraceptive::create($request->validated());
        $this->toast('Data ALOKON berhasil ditambahkan.');

        return back();
    }

    public function update(ContraceptiveRequest $request, Contraceptive $contraceptive): RedirectResponse
    {
        $contraceptive->update($request->validated());
        $this->toast('Data ALOKON berhasil diperbarui.');

        return back();
    }

    public function destroy(Contraceptive $contraceptive): RedirectResponse
    {
        if ($contraceptive->batches()->exists()) {
            $this->toast('ALOKON sudah memiliki riwayat batch/transaksi dan tidak dapat dihapus.', 'error');

            return back();
        }

        $contraceptive->delete();
        $this->toast('Data ALOKON berhasil dihapus.');

        return back();
    }
}
