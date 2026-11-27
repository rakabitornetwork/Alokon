<?php

namespace App\Http\Resources;

use App\Models\StockTransaction;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin StockTransaction
 */
class StockTransactionResource extends JsonResource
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
            'reference_number' => $this->reference_number,
            'type' => $this->type->value,
            'type_label' => $this->type->label(),
            'source' => $this->source,
            'document_number' => $this->document_number,
            'transaction_date' => $this->transaction_date->toDateString(),
            'notes' => $this->notes,
            'facility' => new FacilityResource($this->whenLoaded('facility')),
            'user' => new UserResource($this->whenLoaded('user')),
            'items' => StockTransactionItemResource::collection($this->whenLoaded('items')),
            'items_count' => $this->whenCounted('items'),
            'total_quantity' => $this->when(isset($this->items_sum_quantity), fn (): int => (int) $this->items_sum_quantity),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
