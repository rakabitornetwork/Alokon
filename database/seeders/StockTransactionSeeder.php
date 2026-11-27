<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\Contraceptive;
use App\Models\ContraceptiveBatch;
use App\Models\Facility;
use App\Models\StockTransaction;
use App\Models\User;
use App\Services\StockService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Builds twelve months of realistic stock history through StockService so all balances stay consistent.
 */
class StockTransactionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(StockService $stockService): void
    {
        if (StockTransaction::query()->exists()) {
            return;
        }

        mt_srand(2026);

        $user = User::query()->where('role', UserRole::Admin)->firstOrFail();
        $contraceptives = Contraceptive::query()->orderBy('id')->get();
        $facilityIds = Facility::query()->pluck('id');

        for ($monthsAgo = 11; $monthsAgo >= 0; $monthsAgo--) {
            $month = today()->startOfMonth()->subMonths($monthsAgo);

            if ($monthsAgo % 3 === 2) {
                $this->seedReceipt($stockService, $user, $contraceptives, $month->copy()->addDays(2)->toDateString());
            }

            foreach ([8, 15, 22] as $day) {
                $date = $month->copy()->addDays($day - 1);

                if ($date->isFuture()) {
                    continue;
                }

                $this->seedDistribution($stockService, $user, $contraceptives, $facilityIds, $date->toDateString());
            }
        }

        $this->seedNearExpiryReceipt($stockService, $user, $contraceptives);
        $this->seedOpnameAndDisposal($stockService, $user);
    }

    /**
     * @param  Collection<int, Contraceptive>  $contraceptives
     */
    private function seedReceipt(StockService $stockService, User $user, Collection $contraceptives, string $date): void
    {
        $stockService->receive($user, [
            'transaction_date' => $date,
            'source' => mt_rand(0, 1) === 1 ? 'Perwakilan BKKBN Provinsi' : 'Dinas Kesehatan Provinsi',
            'document_number' => sprintf('SBBK/%03d/BKKBN/%s', mt_rand(100, 999), substr($date, 0, 4)),
            'notes' => 'Penerimaan rutin triwulan.',
            'items' => $contraceptives
                // Implants are deliberately under-supplied so the low-stock alert has data.
                ->map(fn (Contraceptive $contraceptive): array => [
                    'contraceptive_id' => $contraceptive->id,
                    'batch_number' => sprintf('%s%s%02d', substr($contraceptive->code, 0, 3), str_replace('-', '', substr($date, 2, 5)), $contraceptive->id),
                    'expired_date' => today()->addMonths(mt_rand(10, 30))->toDateString(),
                    'quantity' => str_starts_with($contraceptive->code, 'IMP') ? (int) ($contraceptive->min_stock * 0.9) : $contraceptive->min_stock * mt_rand(2, 4),
                    'unit_price' => mt_rand(15, 250) * 100,
                ])
                ->all(),
        ]);
    }

    /**
     * @param  Collection<int, Contraceptive>  $contraceptives
     * @param  Collection<int, int>  $facilityIds
     */
    private function seedDistribution(StockService $stockService, User $user, Collection $contraceptives, Collection $facilityIds, string $date): void
    {
        $items = $contraceptives
            ->random(mt_rand(5, 9))
            ->map(fn (Contraceptive $contraceptive): array => [
                'contraceptive_id' => $contraceptive->id,
                'quantity' => min(
                    (int) round($contraceptive->min_stock * mt_rand(12, 35) / 100),
                    (int) ContraceptiveBatch::query()->where('contraceptive_id', $contraceptive->id)->distributable()->sum('current_qty'),
                ),
            ])
            ->filter(fn (array $line): bool => $line['quantity'] > 0)
            ->values()
            ->all();

        if ($items === []) {
            return;
        }

        try {
            $stockService->distribute($user, [
                'facility_id' => $facilityIds->random(),
                'transaction_date' => $date,
                'notes' => 'Permintaan rutin LB3/F-II KB.',
                'items' => $items,
            ]);
        } catch (ValidationException) {
            // Skip requests that exceed available stock, as a real warehouse would.
        }
    }

    /**
     * Receive batches that expire soon so the 30/60/90 day alerts are populated.
     *
     * @param  Collection<int, Contraceptive>  $contraceptives
     */
    private function seedNearExpiryReceipt(StockService $stockService, User $user, Collection $contraceptives): void
    {
        $expiryOffsets = [20, 45, 75, 85, -10];

        $stockService->receive($user, [
            'transaction_date' => today()->subDays(3)->toDateString(),
            'source' => 'Relokasi Gudang Kabupaten Tetangga',
            'document_number' => 'SBBK/RELOK/'.today()->format('Y'),
            'notes' => 'Relokasi stok mendekati kedaluwarsa, segera distribusikan.',
            'items' => $contraceptives
                ->take(count($expiryOffsets))
                ->values()
                ->map(fn (Contraceptive $contraceptive, int $index): array => [
                    'contraceptive_id' => $contraceptive->id,
                    'batch_number' => 'REL-'.str_pad((string) ($index + 1), 3, '0', STR_PAD_LEFT),
                    'expired_date' => today()->addDays($expiryOffsets[$index])->toDateString(),
                    'quantity' => mt_rand(20, 60),
                    'unit_price' => mt_rand(15, 120) * 100,
                ])
                ->all(),
        ]);
    }

    private function seedOpnameAndDisposal(StockService $stockService, User $user): void
    {
        DB::transaction(function () use ($stockService, $user): void {
            $opnameBatch = ContraceptiveBatch::query()->inStock()->whereDate('expired_date', '>', today()->addYear())->orderBy('id')->firstOrFail();

            $stockService->adjust($user, [
                'transaction_date' => today()->subDays(2)->toDateString(),
                'notes' => 'Stock opname akhir bulan.',
                'items' => [[
                    'contraceptive_batch_id' => $opnameBatch->id,
                    'physical_qty' => max(0, $opnameBatch->current_qty - 5),
                    'notes' => 'Selisih kurang 5, kemasan hilang.',
                ]],
            ]);

            $damagedBatch = ContraceptiveBatch::query()->inStock()->whereKeyNot($opnameBatch->id)->orderByDesc('current_qty')->firstOrFail();

            $stockService->dispose($user, [
                'transaction_date' => today()->subDay()->toDateString(),
                'document_number' => 'BAP/001/GUDANG/'.today()->format('Y'),
                'notes' => 'Kemasan rusak akibat kebocoran atap gudang.',
                'items' => [[
                    'contraceptive_batch_id' => $damagedBatch->id,
                    'quantity' => 10,
                    'notes' => 'Kemasan basah dan sobek.',
                ]],
            ]);
        });
    }
}
