<?php

namespace Database\Seeders;

use App\Enums\ContraceptiveUnit;
use App\Models\Category;
use App\Models\Contraceptive;
use Illuminate\Database\Seeder;

class ContraceptiveSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $categoryIds = Category::query()->pluck('id', 'name');

        $items = [
            ['Pil KB', 'PIL-KOM-01', 'Pil KB Kombinasi', 'Microgynon', ContraceptiveUnit::Strip, 600, 'Levonorgestrel 0,15 mg + Etinilestradiol 0,03 mg, 28 tablet/strip.'],
            ['Pil KB', 'PIL-PRO-01', 'Pil KB Progestin (Laktasi)', 'Andalan Laktasi', ContraceptiveUnit::Strip, 300, 'Linestrenol 0,5 mg untuk ibu menyusui.'],
            ['Suntik KB 1 Bulan', 'SNT-1BL-01', 'Suntik KB Kombinasi 1 Bulan', 'Cyclofem', ContraceptiveUnit::Vial, 250, 'Medroksiprogesteron asetat 25 mg + estradiol sipionat 5 mg.'],
            ['Suntik KB 3 Bulan', 'SNT-3BL-01', 'Suntik KB DMPA 3 Bulan', 'Depo Progestin', ContraceptiveUnit::Vial, 800, 'DMPA 150 mg/ml, vial 1 ml.'],
            ['Suntik KB 3 Bulan', 'SNT-3BL-02', 'Suntik KB DMPA 3 Bulan (Prefilled)', 'Triclofem', ContraceptiveUnit::Vial, 400, 'DMPA 150 mg dalam spuit siap pakai.'],
            ['Kondom', 'KDM-01', 'Kondom Pria', 'Sutra', ContraceptiveUnit::Box, 200, 'Isi 12 pcs/box, lateks berpelumas.'],
            ['Kondom', 'KDM-02', 'Kondom Pria Program', 'Andalan', ContraceptiveUnit::Pcs, 1500, 'Kondom program BKKBN, kemasan satuan.'],
            ['IUD/AKDR', 'IUD-01', 'IUD Copper T 380A', 'Andalan CuT 380A', ContraceptiveUnit::Set, 60, 'Masa efektif 10 tahun, lengkap dengan inserter.'],
            ['IUD/AKDR', 'IUD-02', 'IUD Pasca Persalinan', 'Nova T', ContraceptiveUnit::Set, 30, 'Untuk pemasangan pasca plasenta.'],
            ['Implan/Susuk', 'IMP-01', 'Implan 1 Batang', 'Implanon NXT', ContraceptiveUnit::Set, 80, 'Etonogestrel 68 mg, masa efektif 3 tahun.'],
            ['Implan/Susuk', 'IMP-02', 'Implan 2 Batang', 'Jadena', ContraceptiveUnit::Set, 100, 'Levonorgestrel 2 x 75 mg, masa efektif 4 tahun.'],
        ];

        foreach ($items as [$category, $code, $name, $brand, $unit, $minStock, $description]) {
            Contraceptive::updateOrCreate(['code' => $code], [
                'category_id' => $categoryIds[$category],
                'name' => $name,
                'brand' => $brand,
                'unit' => $unit,
                'min_stock' => $minStock,
                'description' => $description,
            ]);
        }
    }
}
