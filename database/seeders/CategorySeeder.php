<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $categories = [
            'Pil KB' => 'Pil kontrasepsi oral kombinasi dan progestin.',
            'Suntik KB 1 Bulan' => 'Kontrasepsi suntik kombinasi yang diberikan setiap bulan.',
            'Suntik KB 3 Bulan' => 'Kontrasepsi suntik progestin (DMPA) yang diberikan setiap 3 bulan.',
            'Kondom' => 'Kontrasepsi barier untuk pria.',
            'IUD/AKDR' => 'Alat Kontrasepsi Dalam Rahim jangka panjang.',
            'Implan/Susuk' => 'Alat kontrasepsi bawah kulit (AKBK) 1 dan 2 batang.',
        ];

        foreach ($categories as $name => $description) {
            Category::updateOrCreate(['name' => $name], ['description' => $description]);
        }
    }
}
