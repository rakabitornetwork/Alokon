<?php

namespace Database\Seeders;

use App\Enums\FacilityType;
use App\Models\Facility;
use Illuminate\Database\Seeder;

class FacilitySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $facilities = [
            ['PKM-001', 'Puskesmas Sukamaju', FacilityType::Puskesmas, 'Jl. Raya Sukamaju No. 12', 'dr. Rina Kartika', '081234560001'],
            ['PKM-002', 'Puskesmas Cibeunying', FacilityType::Puskesmas, 'Jl. Cikutra No. 45', 'Bd. Siti Aminah', '081234560002'],
            ['PKM-003', 'Puskesmas Kiaracondong', FacilityType::Puskesmas, 'Jl. Kiaracondong No. 210', 'dr. Hendra Wijaya', '081234560003'],
            ['PKM-004', 'Puskesmas Arcamanik', FacilityType::Puskesmas, 'Jl. Pacuan Kuda No. 7', 'Bd. Lilis Suryani', '081234560004'],
            ['KKB-001', 'Klinik KB Harapan Keluarga', FacilityType::KlinikKb, 'Jl. Merdeka No. 88', 'Bd. Dewi Lestari', '081234560005'],
            ['KKB-002', 'Klinik Pratama Sehat Sejahtera', FacilityType::KlinikKb, 'Jl. Soekarno Hatta No. 301', 'dr. Yusuf Hidayat', '081234560006'],
            ['BPM-001', 'BPM Bidan Nurhayati', FacilityType::BidanPraktikMandiri, 'Kp. Babakan RT 03/05', 'Bd. Nurhayati', '081234560007'],
            ['BPM-002', 'BPM Bidan Yuyun', FacilityType::BidanPraktikMandiri, 'Jl. Cijerah Gg. Mawar No. 3', 'Bd. Yuyun Rahayu', '081234560008'],
            ['RSU-001', 'RSUD Kota', FacilityType::RumahSakit, 'Jl. Rumah Sakit No. 1', 'Ns. Agus Santoso', '081234560009'],
            ['GDC-001', 'Gudang Cabang Kecamatan Timur', FacilityType::GudangCabang, 'Komplek Perkantoran Kec. Timur', 'Bapak Dedi Kurnia', '081234560010'],
        ];

        foreach ($facilities as [$code, $name, $type, $address, $picName, $phone]) {
            Facility::updateOrCreate(['code' => $code], [
                'name' => $name,
                'type' => $type,
                'address' => $address,
                'pic_name' => $picName,
                'phone' => $phone,
            ]);
        }
    }
}
