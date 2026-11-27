<?php

namespace App\Services;

use App\Enums\TransactionType;
use App\Models\Contraceptive;
use App\Models\ContraceptiveBatch;
use App\Models\StockTransaction;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * All stock mutations go through this service so every change is atomic and batch-aware.
 */
class StockService
{
    /**
     * Record a goods receipt, creating new batches or topping up existing ones.
     *
     * @param  array{transaction_date: string, source: string, document_number?: string|null, notes?: string|null, items: list<array{contraceptive_id: int, batch_number: string, expired_date: string, quantity: int, unit_price?: float|int|string|null, notes?: string|null}>}  $data
     */
    public function receive(User $user, array $data): StockTransaction
    {
        return DB::transaction(function () use ($user, $data): StockTransaction {
            $transaction = $this->createTransaction($user, TransactionType::In, $data, [
                'source' => $data['source'],
                'document_number' => $data['document_number'] ?? null,
            ]);

            foreach ($data['items'] as $index => $line) {
                $batchNumber = trim($line['batch_number']);

                $batch = ContraceptiveBatch::query()
                    ->where('contraceptive_id', $line['contraceptive_id'])
                    ->where('batch_number', $batchNumber)
                    ->lockForUpdate()
                    ->first();

                if ($batch === null) {
                    $batch = ContraceptiveBatch::create([
                        'contraceptive_id' => $line['contraceptive_id'],
                        'batch_number' => $batchNumber,
                        'expired_date' => $line['expired_date'],
                        'initial_qty' => $line['quantity'],
                        'current_qty' => $line['quantity'],
                        'unit_price' => $line['unit_price'] ?? 0,
                    ]);
                } else {
                    if (! $batch->expired_date->isSameDay(Carbon::parse($line['expired_date']))) {
                        throw ValidationException::withMessages([
                            "items.{$index}.expired_date" => "Batch {$batchNumber} sudah terdaftar dengan tanggal kedaluwarsa {$batch->expired_date->format('d/m/Y')}.",
                        ]);
                    }

                    $batch->increment('initial_qty', $line['quantity']);
                    $batch->increment('current_qty', $line['quantity']);
                }

                $transaction->items()->create([
                    'contraceptive_batch_id' => $batch->id,
                    'quantity' => $line['quantity'],
                    'notes' => $line['notes'] ?? null,
                ]);
            }

            return $transaction->load('items.batch.contraceptive');
        });
    }

    /**
     * Distribute stock to a facility, automatically consuming the earliest-expiring batches first (FEFO).
     *
     * @param  array{facility_id: int, transaction_date: string, document_number?: string|null, notes?: string|null, items: list<array{contraceptive_id: int, quantity: int}>}  $data
     */
    public function distribute(User $user, array $data): StockTransaction
    {
        return DB::transaction(function () use ($user, $data): StockTransaction {
            $transaction = $this->createTransaction($user, TransactionType::Out, $data, [
                'facility_id' => $data['facility_id'],
                'document_number' => $data['document_number'] ?? null,
            ]);

            foreach ($this->groupQuantitiesByContraceptive($data['items']) as $contraceptiveId => $request) {
                $allocations = $this->allocateFefo($contraceptiveId, $request['quantity'], lock: true, errorKey: "items.{$request['index']}.quantity");

                foreach ($allocations as $allocation) {
                    $allocation['batch']->decrement('current_qty', $allocation['quantity']);

                    $transaction->items()->create([
                        'contraceptive_batch_id' => $allocation['batch']->id,
                        'quantity' => $allocation['quantity'],
                    ]);
                }
            }

            return $transaction->load('items.batch.contraceptive');
        });
    }

    /**
     * Preview which batches a distribution would consume, without changing stock.
     *
     * @return array{allocations: list<array{batch: ContraceptiveBatch, quantity: int}>, available: int, shortage: int}
     */
    public function suggestFefo(int $contraceptiveId, int $quantity): array
    {
        $batches = ContraceptiveBatch::query()
            ->where('contraceptive_id', $contraceptiveId)
            ->distributable()
            ->get();

        $available = (int) $batches->sum('current_qty');

        return [
            'allocations' => $this->planAllocations($batches, min($quantity, $available)),
            'available' => $available,
            'shortage' => max(0, $quantity - $available),
        ];
    }

    /**
     * Record a stock opname: set each batch to its physically counted quantity and log the difference.
     *
     * @param  array{transaction_date: string, notes?: string|null, items: list<array{contraceptive_batch_id: int, physical_qty: int, notes?: string|null}>}  $data
     */
    public function adjust(User $user, array $data): StockTransaction
    {
        return DB::transaction(function () use ($user, $data): StockTransaction {
            $transaction = $this->createTransaction($user, TransactionType::Adjustment, $data);

            $hasDifference = false;

            foreach ($data['items'] as $line) {
                $batch = ContraceptiveBatch::query()->lockForUpdate()->findOrFail($line['contraceptive_batch_id']);
                $difference = $line['physical_qty'] - $batch->current_qty;

                if ($difference === 0) {
                    continue;
                }

                $hasDifference = true;
                $batch->update(['current_qty' => $line['physical_qty']]);

                $transaction->items()->create([
                    'contraceptive_batch_id' => $batch->id,
                    'quantity' => $difference,
                    'notes' => $line['notes'] ?? null,
                ]);
            }

            if (! $hasDifference) {
                throw ValidationException::withMessages([
                    'items' => 'Tidak ada selisih antara stok fisik dan stok sistem.',
                ]);
            }

            return $transaction->load('items.batch.contraceptive');
        });
    }

    /**
     * Remove damaged or expired stock from inventory (Berita Acara Pemusnahan).
     *
     * @param  array{transaction_date: string, document_number?: string|null, notes?: string|null, items: list<array{contraceptive_batch_id: int, quantity: int, notes?: string|null}>}  $data
     */
    public function dispose(User $user, array $data): StockTransaction
    {
        return DB::transaction(function () use ($user, $data): StockTransaction {
            $transaction = $this->createTransaction($user, TransactionType::Expired, $data, [
                'document_number' => $data['document_number'] ?? null,
            ]);

            foreach ($data['items'] as $index => $line) {
                $batch = ContraceptiveBatch::query()->lockForUpdate()->findOrFail($line['contraceptive_batch_id']);

                if ($line['quantity'] > $batch->current_qty) {
                    throw ValidationException::withMessages([
                        "items.{$index}.quantity" => "Jumlah melebihi stok batch {$batch->batch_number} (tersisa {$batch->current_qty}).",
                    ]);
                }

                $batch->decrement('current_qty', $line['quantity']);

                $transaction->items()->create([
                    'contraceptive_batch_id' => $batch->id,
                    'quantity' => $line['quantity'],
                    'notes' => $line['notes'] ?? null,
                ]);
            }

            return $transaction->load('items.batch.contraceptive');
        });
    }

    /**
     * @return list<array{batch: ContraceptiveBatch, quantity: int}>
     */
    private function allocateFefo(int $contraceptiveId, int $quantity, bool $lock, string $errorKey): array
    {
        $query = ContraceptiveBatch::query()
            ->where('contraceptive_id', $contraceptiveId)
            ->distributable();

        if ($lock) {
            $query->lockForUpdate();
        }

        $batches = $query->get();
        $available = (int) $batches->sum('current_qty');

        if ($available < $quantity) {
            $name = Contraceptive::query()->whereKey($contraceptiveId)->value('name');

            throw ValidationException::withMessages([
                $errorKey => "Stok {$name} tidak mencukupi. Tersedia {$available} (belum kedaluwarsa), diminta {$quantity}.",
            ]);
        }

        return $this->planAllocations($batches, $quantity);
    }

    /**
     * Walk batches (already in FEFO order) taking stock until the quantity is covered.
     *
     * @param  Collection<int, ContraceptiveBatch>  $batches
     * @return list<array{batch: ContraceptiveBatch, quantity: int}>
     */
    private function planAllocations(Collection $batches, int $quantity): array
    {
        $allocations = [];
        $remaining = $quantity;

        foreach ($batches as $batch) {
            if ($remaining === 0) {
                break;
            }

            $taken = min($remaining, $batch->current_qty);
            $allocations[] = ['batch' => $batch, 'quantity' => $taken];
            $remaining -= $taken;
        }

        return $allocations;
    }

    /**
     * Merge duplicate lines for the same item, remembering the first line index for error reporting.
     *
     * @param  list<array{contraceptive_id: int, quantity: int}>  $items
     * @return Collection<int, array{index: int, quantity: int}>
     */
    private function groupQuantitiesByContraceptive(array $items): Collection
    {
        return collect($items)
            ->map(fn (array $line, int $index): array => [...$line, 'index' => $index])
            ->groupBy('contraceptive_id')
            ->map(fn (Collection $lines): array => [
                'index' => $lines->first()['index'],
                'quantity' => (int) $lines->sum('quantity'),
            ]);
    }

    /**
     * @param  array{transaction_date: string, notes?: string|null}  $data
     * @param  array<string, mixed>  $attributes
     */
    private function createTransaction(User $user, TransactionType $type, array $data, array $attributes = []): StockTransaction
    {
        return StockTransaction::create([
            'reference_number' => $this->nextReferenceNumber($type, Carbon::parse($data['transaction_date'])),
            'type' => $type,
            'user_id' => $user->id,
            'transaction_date' => $data['transaction_date'],
            'notes' => $data['notes'] ?? null,
            ...$attributes,
        ]);
    }

    /**
     * Generate a sequential document number such as `SBBK/202611/0007`.
     */
    private function nextReferenceNumber(TransactionType $type, Carbon $date): string
    {
        $prefix = $type->referencePrefix().'/'.$date->format('Ym').'/';

        $latest = StockTransaction::query()
            ->where('reference_number', 'like', $prefix.'%')
            ->lockForUpdate()
            ->orderByDesc('reference_number')
            ->value('reference_number');

        $sequence = $latest === null ? 1 : ((int) substr($latest, strlen($prefix))) + 1;

        return $prefix.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT);
    }
}
