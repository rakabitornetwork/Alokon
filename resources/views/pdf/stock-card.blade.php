@extends('pdf.layout', ['title' => 'Kartu Stok '.$contraceptive->code])

@section('content')
    <h2>Kartu Stok</h2>
    <div class="subtitle">
        {{ $contraceptive->code }} &mdash; {{ $contraceptive->name }} ({{ $contraceptive->unit->label() }})<br>
        Periode {{ $dateFrom->translatedFormat('d F Y') }} s/d {{ $dateTo->translatedFormat('d F Y') }}
        &middot; Batch: {{ $batch?->batch_number ?? 'Semua batch' }}
    </div>

    <table class="data">
        <thead>
            <tr>
                <th style="width: 9%;">Tanggal</th>
                <th style="width: 14%;">No. Dokumen</th>
                <th style="width: 13%;">Jenis</th>
                <th>Keterangan</th>
                <th style="width: 11%;">No. Batch</th>
                <th style="width: 9%;">ED</th>
                <th style="width: 8%;">Masuk</th>
                <th style="width: 8%;">Keluar</th>
                <th style="width: 8%;">Saldo</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <td colspan="8"><em>Saldo awal</em></td>
                <td class="right">{{ number_format($report['opening_balance'], 0, ',', '.') }}</td>
            </tr>
            @forelse ($report['rows'] as $row)
                <tr>
                    <td class="center">{{ \Illuminate\Support\Carbon::parse($row['date'])->format('d/m/Y') }}</td>
                    <td>{{ $row['reference_number'] }}</td>
                    <td>{{ $row['type_label'] }}</td>
                    <td>{{ $row['description'] }}</td>
                    <td>{{ $row['batch_number'] }}</td>
                    <td class="center">{{ \Illuminate\Support\Carbon::parse($row['expired_date'])->format('d/m/Y') }}</td>
                    <td class="right">{{ $row['in'] ? number_format($row['in'], 0, ',', '.') : '' }}</td>
                    <td class="right">{{ $row['out'] ? number_format($row['out'], 0, ',', '.') : '' }}</td>
                    <td class="right">{{ number_format($row['balance'], 0, ',', '.') }}</td>
                </tr>
            @empty
                <tr><td colspan="9" class="center muted">Tidak ada mutasi pada periode ini.</td></tr>
            @endforelse
        </tbody>
        <tfoot>
            <tr>
                <td colspan="6" class="right">Total / Saldo Akhir</td>
                <td class="right">{{ number_format($report['total_in'], 0, ',', '.') }}</td>
                <td class="right">{{ number_format($report['total_out'], 0, ',', '.') }}</td>
                <td class="right">{{ number_format($report['closing_balance'], 0, ',', '.') }}</td>
            </tr>
        </tfoot>
    </table>
@endsection
