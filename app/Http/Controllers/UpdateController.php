<?php

namespace App\Http\Controllers;

use App\Services\AppUpdater;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class UpdateController extends Controller
{
    public function index(AppUpdater $updater): Response
    {
        return Inertia::render('Updates/Index', [
            'version' => $updater->currentVersion(),
            'requirements' => $updater->requirements(),
            'status' => $updater->status(),
        ]);
    }

    public function check(AppUpdater $updater): JsonResponse
    {
        try {
            return response()->json($updater->checkForUpdates());
        } catch (RuntimeException $exception) {
            return response()->json(['message' => $exception->getMessage()], 422);
        }
    }

    public function status(AppUpdater $updater): JsonResponse
    {
        return response()->json($updater->status());
    }

    public function store(Request $request, AppUpdater $updater): RedirectResponse
    {
        $skipBackup = $request->boolean('skip_backup');

        if (! $updater->isReady()) {
            $this->toast('Server belum memenuhi prasyarat pembaruan. Periksa daftar prasyarat.', 'error');

            return back();
        }

        if (! $updater->reserve($skipBackup)) {
            $this->toast('Pembaruan lain sedang berjalan.', 'error');

            return back();
        }

        $updater->launch($skipBackup);
        $this->toast('Pembaruan dimulai. Pantau progresnya di halaman ini.');

        return back();
    }
}
