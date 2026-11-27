<?php

namespace App\Enums;

enum FacilityType: string
{
    case Puskesmas = 'puskesmas';
    case KlinikKb = 'klinik_kb';
    case BidanPraktikMandiri = 'bpm';
    case RumahSakit = 'rumah_sakit';
    case GudangCabang = 'gudang_cabang';

    public function label(): string
    {
        return match ($this) {
            self::Puskesmas => 'Puskesmas',
            self::KlinikKb => 'Klinik KB',
            self::BidanPraktikMandiri => 'Bidan Praktik Mandiri (BPM)',
            self::RumahSakit => 'Rumah Sakit',
            self::GudangCabang => 'Gudang Cabang',
        };
    }
}
