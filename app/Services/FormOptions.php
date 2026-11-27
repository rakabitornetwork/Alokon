<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Contraceptive;
use App\Models\Facility;
use BackedEnum;

/**
 * Lightweight option lists for select inputs on Inertia pages.
 */
class FormOptions
{
    /**
     * @param  class-string<BackedEnum>  $enum
     * @return list<array{value: string, label: string}>
     */
    public function fromEnum(string $enum): array
    {
        return array_map(
            fn (BackedEnum $case): array => ['value' => (string) $case->value, 'label' => $case->label()],
            $enum::cases(),
        );
    }

    /**
     * @return list<array{id: int, name: string}>
     */
    public function categories(): array
    {
        return Category::query()->orderBy('name')->get(['id', 'name'])->toArray();
    }

    /**
     * @return list<array{id: int, code: string, name: string, unit: string, usable_stock: int}>
     */
    public function contraceptives(): array
    {
        return Contraceptive::query()
            ->withStockTotals()
            ->orderBy('name')
            ->get()
            ->map(fn (Contraceptive $contraceptive): array => [
                'id' => $contraceptive->id,
                'code' => $contraceptive->code,
                'name' => $contraceptive->name,
                'unit' => $contraceptive->unit->label(),
                'usable_stock' => (int) $contraceptive->usable_stock,
            ])
            ->all();
    }

    /**
     * @return list<array{id: int, code: string, name: string}>
     */
    public function facilities(): array
    {
        return Facility::query()->orderBy('name')->get(['id', 'code', 'name'])->toArray();
    }
}
