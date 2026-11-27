<?php

namespace App\Http\Resources;

use App\Models\StockTransactionItem;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin StockTransactionItem
 */
class StockTransactionItemResource extends JsonResource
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
            'quantity' => $this->quantity,
            'notes' => $this->notes,
            'batch' => new ContraceptiveBatchResource($this->whenLoaded('batch')),
        ];
    }
}
