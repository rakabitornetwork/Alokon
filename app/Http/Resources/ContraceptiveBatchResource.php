<?php

namespace App\Http\Resources;

use App\Models\ContraceptiveBatch;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ContraceptiveBatch
 */
class ContraceptiveBatchResource extends JsonResource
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
            'contraceptive_id' => $this->contraceptive_id,
            'contraceptive' => new ContraceptiveResource($this->whenLoaded('contraceptive')),
            'batch_number' => $this->batch_number,
            'expired_date' => $this->expired_date->toDateString(),
            'days_to_expiry' => (int) today()->diffInDays($this->expired_date, false),
            'initial_qty' => $this->initial_qty,
            'current_qty' => $this->current_qty,
            'unit_price' => (float) $this->unit_price,
        ];
    }
}
