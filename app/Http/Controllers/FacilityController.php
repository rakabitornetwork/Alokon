<?php

namespace App\Http\Controllers;

use App\Enums\FacilityType;
use App\Http\Requests\FacilityRequest;
use App\Http\Resources\FacilityResource;
use App\Models\Facility;
use App\Services\FormOptions;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class FacilityController extends Controller
{
    public function index(Request $request, FormOptions $options): Response
    {
        $validated = $request->validate([
            'type' => ['nullable', Rule::enum(FacilityType::class)],
        ]);

        $search = $request->string('search')->trim()->value();
        $type = $validated['type'] ?? null;

        $facilities = Facility::query()
            ->withCount('stockTransactions')
            ->when($search !== '', fn (Builder $query) => $query->where(function (Builder $query) use ($search): void {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%")
                    ->orWhere('pic_name', 'like', "%{$search}%");
            }))
            ->when($type, fn (Builder $query) => $query->where('type', $type))
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Facilities/Index', [
            'facilities' => FacilityResource::collection($facilities),
            'filters' => ['search' => $search, 'type' => $type],
            'types' => $options->fromEnum(FacilityType::class),
        ]);
    }

    public function store(FacilityRequest $request): RedirectResponse
    {
        Facility::create($request->validated());
        $this->toast('Faskes berhasil ditambahkan.');

        return back();
    }

    public function update(FacilityRequest $request, Facility $facility): RedirectResponse
    {
        $facility->update($request->validated());
        $this->toast('Faskes berhasil diperbarui.');

        return back();
    }

    public function destroy(Facility $facility): RedirectResponse
    {
        if ($facility->stockTransactions()->exists()) {
            $this->toast('Faskes sudah memiliki riwayat distribusi dan tidak dapat dihapus.', 'error');

            return back();
        }

        $facility->delete();
        $this->toast('Faskes berhasil dihapus.');

        return back();
    }
}
