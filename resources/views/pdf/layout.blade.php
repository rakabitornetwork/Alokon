<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>{{ $title ?? config('app.name') }}</title>
    <style>
        * { font-family: DejaVu Sans, sans-serif; }
        body { font-size: 10px; color: #111; margin: 0; }
        .kop { border-bottom: 2px solid #111; padding-bottom: 6px; margin-bottom: 12px; }
        .kop h1 { font-size: 14px; margin: 0; text-transform: uppercase; }
        .kop p { margin: 2px 0 0; font-size: 9px; color: #444; }
        h2 { font-size: 13px; text-align: center; margin: 4px 0 2px; text-transform: uppercase; }
        .subtitle { text-align: center; margin-bottom: 12px; }
        table { width: 100%; border-collapse: collapse; }
        table.data th, table.data td { border: 1px solid #555; padding: 4px 5px; }
        table.data th { background: #e8eef5; font-weight: bold; text-align: center; }
        table.meta td { padding: 2px 4px; vertical-align: top; }
        .right { text-align: right; }
        .center { text-align: center; }
        .muted { color: #555; }
        tfoot td { font-weight: bold; background: #f4f4f4; }
        .signatures { margin-top: 28px; }
        .signatures td { text-align: center; width: 33%; vertical-align: top; }
        .signatures .space { height: 56px; }
    </style>
</head>
<body>
    <div class="kop">
        <h1>{{ config('app.name', 'SI ALOKON') }} &mdash; Gudang Alat dan Obat Kontrasepsi</h1>
        <p>Sistem Informasi Manajemen Inventori &amp; Distribusi ALOKON Program KB</p>
    </div>

    @yield('content')

    <p class="muted" style="margin-top: 16px;">Dicetak pada {{ now()->translatedFormat('d F Y H:i') }}</p>
</body>
</html>
