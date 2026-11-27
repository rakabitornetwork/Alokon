<?php

namespace App\Http\Resources;

use App\Models\Contraceptive;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Contraceptive
 */
class ContraceptiveResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'category_id' => $this->category_id,
            'category' => new CategoryResource($this->whenLoaded('category')),
            'code' => $this->code,
            'name' => $this->name,
            'brand' => $this->brand,
            'unit' => $this->unit->value,
            'unit_label' => $this->unit->label(),
            'min_stock' => $this->min_stock,
            'description' => $this->description,
            'total_stock' => $this->when(isset($this->total_stock), fn (): int => (int) $this->total_stock),
            'usable_stock' => $this->when(isset($this->usable_stock), fn (): int => (int) $this->usable_stock),
        ];
    }
}
