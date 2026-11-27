<?php

namespace App\Enums;

enum ContraceptiveUnit: string
{
    case Strip = 'strip';
    case Vial = 'vial';
    case Pcs = 'pcs';
    case Set = 'set';
    case Box = 'box';

    public function label(): string
    {
        return ucfirst($this->value);
    }
}
