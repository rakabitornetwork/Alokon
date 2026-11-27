@extends('pdf.layout', ['title' => 'Laporan Mutasi '.$month->format('Y-m')])

@section('content')
    <h2>Laporan Mutasi Alat dan Obat Kontrasepsi</h2>
    <div class="subtitle">Bulan {{ $month->translatedFormat('F Y') }}</div>

    <table class="data">
        <thead>
            <tr>
                <th style="width: 4%;">No</th>
                <th style="width: 10%;">Kode</th>
                <th>Nama ALOKON</th>
                <th style="width: 12%;">Kategori</th>
                <th style="width: 6%;">Satuan</th>
                <th style="width: 8%;">Saldo Awal</th>
                <th style="width: 8%;">Penerimaan</th>
                <th style="width: 8%;">Pengeluaran</th>
                <th style="width: 7%;">Rusak/ED</th>
                <th style="width: 8%;">Penyesuaian</th>
                <th style="width: 8%;">Saldo Akhir</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($rows as $row)
                <tr>
                    <td class="center">{{ $loop->iteration }}</td>
                    <td>{{ $row['code'] }}</td>
                    <td>{{ $row['name'] }}</td>
                    <td>{{ $row['category'] }}</td>
                    <td class="center">{{ $row['unit'] }}</td>
                    <td class="right">{{ number_format($row['opening'], 0, ',', '.') }}</td>
                    <td class="right">{{ number_format($row['received'], 0, ',', '.') }}</td>
                    <td class="right">{{ number_format($row['distributed'], 0, ',', '.') }}</td>
                    <td class="right">{{ number_format($row['disposed'], 0, ',', '.') }}</td>
                    <td class="right">{{ number_format($row['adjusted'], 0, ',', '.') }}</td>
                    <td class="right">{{ number_format($row['closing'], 0, ',', '.') }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <table class="signatures">
        <tr>
            <td>Petugas Pengelola Logistik<div class="space"></div>( ........................................ )</td>
            <td></td>
            <td>Mengetahui,<br>Kepala Gudang<div class="space"></div>( ........................................ )</td>
        </tr>
    </table>
@endsection
