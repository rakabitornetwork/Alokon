<?php

namespace App\Console\Commands;

use App\Services\AppUpdater;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('app:update {--skip-backup : Lewati backup database sebelum migrasi}')]
#[Description('Perbarui aplikasi: git pull, composer install, migrasi, dan optimasi cache')]
class RunAppUpdate extends Command
{
    public function handle(AppUpdater $updater): int
    {
        if (! $updater->run((bool) $this->option('skip-backup'))) {
            $status = $updater->status();
            $this->error($status['error'] ?? 'Pembaruan lain sedang berjalan.');

            return self::FAILURE;
        }

        $this->info('Pembaruan selesai.');

        return self::SUCCESS;
    }
}
