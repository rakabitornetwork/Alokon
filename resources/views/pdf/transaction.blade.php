@extends('pdf.layout')

@section('content')
    <h2>{{ $title }}</h2>
    <div class="subtitle">Nomor: <strong>{{ $transaction->reference_number }}</strong></div>

    <table class="meta" style="margin-bottom: 10px;">
        <tr>
            <td style="width: 18%;">Tanggal</td>
            <td style="width: 32%;">: {{ $transaction->transaction_date->translatedFormat('d F Y') }}</td>
            @if ($transaction->facility)
                <td style="width: 18%;">Faskes Tujuan</td>
                <td>: {{ $transaction->facility->name }} ({{ $transaction->facility->code }})</td>
            @elseif ($transaction->source)
                <td style="width: 18%;">Sumber</td>
                <td>: {{ $transaction->source }}</td>
            @endif
        </tr>
        <tr>
            <td>No. Dokumen</td>
            <td>: {{ $transaction->document_number ?? '-' }}</td>
            @if ($transaction->facility)
                <td>Alamat</td>
                <td>: {{ $transaction->facility->address ?? '-' }}</td>
            @endif
        </tr>
        <tr>
            <td>Petugas</td>
            <td>: {{ $transaction->user->name }}</td>
            <td>Keterangan</td>
            <td>: {{ $transaction->notes ?? '-' }}</td>
        </tr>
    </table>

    <table class="data">
        <thead>
            <tr>
                <th style="width: 4%;">No</th>
                <th style="width: 12%;">Kode</th>
                <th>Nama ALOKON</th>
                <th style="width: 14%;">No. Batch</th>
                <th style="width: 12%;">Kedaluwarsa</th>
                <th style="width: 10%;">Jumlah</th>
                <th style="width: 8%;">Satuan</th>
                <th style="width: 16%;">Keterangan</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($transaction->items as $item)
                <tr>
                    <td class="center">{{ $loop->iteration }}</td>
                    <td>{{ $item->batch->contraceptive->code }}</td>
                    <td>{{ $item->batch->contraceptive->name }}</td>
                    <td>{{ $item->batch->batch_number }}</td>
                    <td class="center">{{ $item->batch->expired_date->format('d/m/Y') }}</td>
                    <td class="right">{{ number_format($item->quantity, 0, ',', '.') }}</td>
                    <td class="center">{{ $item->batch->contraceptive->unit->label() }}</td>
                    <td>{{ $item->notes ?? '' }}</td>
                </tr>
            @endforeach
        </tbody>
        <tfoot>
            <tr>
                <td colspan="5" class="right">Total</td>
                <td class="right">{{ number_format($transaction->items->sum('quantity'), 0, ',', '.') }}</td>
                <td colspan="2"></td>
            </tr>
        </tfoot>
    </table>

    <table class="signatures">
        <tr>
            @if ($transaction->type === \App\Enums\TransactionType::Out)
                <td>Yang Menyerahkan,<br>Petugas Gudang<div class="space"></div>( {{ $transaction->user->name }} )</td>
                <td>Mengetahui,<br>Kepala Gudang<div class="space"></div>( ........................................ )</td>
                <td>Yang Menerima,<br>{{ $transaction->facility?->name }}<div class="space"></div>( {{ $transaction->facility?->pic_name ?? '........................................' }} )</td>
            @elseif ($transaction->type === \App\Enums\TransactionType::Expired)
                <td>Pelaksana,<br>Petugas Gudang<div class="space"></div>( {{ $transaction->user->name }} )</td>
                <td>Saksi,<div class="space"></div><br>( ........................................ )</td>
                <td>Mengetahui,<br>Kepala Gudang<div class="space"></div>( ........................................ )</td>
            @else
                <td>Petugas Gudang<div class="space"></div><br>( {{ $transaction->user->name }} )</td>
                <td></td>
                <td>Mengetahui,<br>Kepala Gudang<div class="space"></div>( ........................................ )</td>
            @endif
        </tr>
    </table>
@endsection
