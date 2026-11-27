<?php

namespace App\Http\Controllers;

use App\Http\Resources\ContraceptiveBatchResource;
use App\Http\Resources\ContraceptiveResource;
use App\Models\Contraceptive;
use App\Models\ContraceptiveBatch;
use App\Services\FormOptions;
use App\Services\InventoryReportService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function stockCard(Request $request, FormOptions $options, InventoryReportService $reports): Response
    {
        $filters = $this->stockCardFilters($request);
        $contraceptive = $filters['contraceptive_id'] ? Contraceptive::query()->with('category')->withStockTotals()->find($filters['contraceptive_id']) : null;

        return Inertia::render('Reports/StockCard', [
            'filters' => [
                ...$filters,
                'date_from' => $filters['date_from']->toDateString(),
                'date_to' => $filters['date_to']->toDateString(),
            ],
            'contraceptives' => $options->contraceptives(),
            'contraceptive' => $contraceptive ? new ContraceptiveResource($contraceptive) : null,
            'batches' => $contraceptive
                ? ContraceptiveBatchResource::collection($contraceptive->batches()->orderBy('expired_date')->get())
                : [],
            'report' => $contraceptive
                ? $reports->stockCard($contraceptive, $filters['date_from'], $filters['date_to'], $filters['batch_id'])
                : null,
        ]);
    }

    public function exportStockCard(Request $request, InventoryReportService $reports): HttpResponse
    {
        $filters = $this->stockCardFilters($request, requireItem: true);
        $format = $this->exportFormat($request);
        $contraceptive = Contraceptive::query()->with('category')->findOrFail($filters['contraceptive_id']);
        $batch = $filters['batch_id'] ? ContraceptiveBatch::query()->find($filters['batch_id']) : null;
        $report = $reports->stockCard($contraceptive, $filters['date_from'], $filters['date_to'], $filters['batch_id']);
        $filename = "kartu-stok-{$contraceptive->code}-{$filters['date_from']->format('Ymd')}-{$filters['date_to']->format('Ymd')}";

        if ($format === 'pdf') {
            return Pdf::loadView('pdf.stock-card', [
                'contraceptive' => $contraceptive,
                'batch' => $batch,
                'report' => $report,
                'dateFrom' => $filters['date_from'],
                'dateTo' => $filters['date_to'],
            ])->setPaper('a4', 'landscape')->stream("{$filename}.pdf");
        }

        $rows = [
            ['KARTU STOK', $contraceptive->code.' - '.$contraceptive->name],
            ['Periode', $filters['date_from']->format('d/m/Y').' s/d '.$filters['date_to']->format('d/m/Y')],
            ['Batch', $batch?->batch_number ?? 'Semua batch'],
            [],
            ['Tanggal', 'No. Dokumen', 'Jenis', 'Keterangan', 'No. Batch', 'Tgl. Kedaluwarsa', 'Masuk', 'Keluar', 'Saldo'],
            ['', '', '', 'Saldo Awal', '', '', '', '', $report['opening_balance']],
        ];

        foreach ($report['rows'] as $row) {
            $rows[] = [$row['date'], $row['reference_number'], $row['type_label'], $row['description'], $row['batch_number'], $row['expired_date'], $row['in'], $row['out'], $row['balance']];
        }

        $rows[] = ['', '', '', 'Total / Saldo Akhir', '', '', $report['total_in'], $report['total_out'], $report['closing_balance']];

        return $this->csvDownload("{$filename}.csv", $rows);
    }

    public function mutation(Request $request, InventoryReportService $reports): Response
    {
        $month = $this->reportMonth($request);

        return Inertia::render('Reports/Mutation', [
            'filters' => ['month' => $month->format('Y-m')],
            'rows' => $reports->monthlyMutation($month),
        ]);
    }

    public function exportMutation(Request $request, InventoryReportService $reports): HttpResponse
    {
        $month = $this->reportMonth($request);
        $format = $this->exportFormat($request);
        $rows = $reports->monthlyMutation($month);
        $filename = 'laporan-mutasi-alokon-'.$month->format('Y-m');

        if ($format === 'pdf') {
            return Pdf::loadView('pdf.mutation', [
                'rows' => $rows,
                'month' => $month,
            ])->setPaper('a4', 'landscape')->stream("{$filename}.pdf");
        }

        $csv = [
            ['LAPORAN MUTASI ALOKON', $month->translatedFormat('F Y')],
            [],
            ['No', 'Kode', 'Nama ALOKON', 'Kategori', 'Satuan', 'Saldo Awal', 'Penerimaan', 'Pengeluaran', 'Rusak/ED', 'Penyesuaian', 'Saldo Akhir'],
        ];

        foreach ($rows as $index => $row) {
            $csv[] = [$index + 1, $row['code'], $row['name'], $row['category'], $row['unit'], $row['opening'], $row['received'], $row['distributed'], $row['disposed'], $row['adjusted'], $row['closing']];
        }

        return $this->csvDownload("{$filename}.csv", $csv);
    }

    /**
     * @return array{contraceptive_id: int|null, batch_id: int|null, date_from: Carbon, date_to: Carbon}
     */
    private function stockCardFilters(Request $request, bool $requireItem = false): array
    {
        $validated = $request->validate([
            'contraceptive_id' => [$requireItem ? 'required' : 'nullable', 'integer', Rule::exists('contraceptives', 'id')],
            'batch_id' => ['nullable', 'integer', Rule::exists('contraceptive_batches', 'id')->where('contraceptive_id', $request->integer('contraceptive_id'))],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
        ]);

        return [
            'contraceptive_id' => isset($validated['contraceptive_id']) ? (int) $validated['contraceptive_id'] : null,
            'batch_id' => isset($validated['batch_id']) ? (int) $validated['batch_id'] : null,
            'date_from' => Carbon::parse($validated['date_from'] ?? today()->startOfMonth()),
            'date_to' => Carbon::parse($validated['date_to'] ?? today()),
        ];
    }

    private function reportMonth(Request $request): Carbon
    {
        $validated = $request->validate(['month' => ['nullable', 'date_format:Y-m']]);

        return isset($validated['month'])
            ? Carbon::createFromFormat('Y-m-d', $validated['month'].'-01')->startOfDay()
            : today()->startOfMonth();
    }

    private function exportFormat(Request $request): string
    {
        return $request->validate(['format' => ['nullable', 'in:csv,pdf']])['format'] ?? 'csv';
    }

    /**
     * Stream rows as a semicolon-delimited CSV with a UTF-8 BOM so Excel opens it correctly.
     *
     * @param  list<list<string|int|float|null>>  $rows
     */
    private function csvDownload(string $filename, array $rows): StreamedResponse
    {
        return response()->streamDownload(function () use ($rows): void {
            $handle = fopen('php://output', 'w');
            fwrite($handle, "\xEF\xBB\xBF");

            foreach ($rows as $row) {
                fputcsv($handle, $row, ';', escape: '');
            }

            fclose($handle);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}
