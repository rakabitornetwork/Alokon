<?php

use App\Http\Controllers\AdjustmentController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\BatchController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\ContraceptiveController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DisposalController;
use App\Http\Controllers\FacilityController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\StockInController;
use App\Http\Controllers\StockOutController;
use App\Http\Controllers\StockTransactionController;
use App\Http\Controllers\UpdateController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function () {
    Route::get('login', [LoginController::class, 'create'])->name('login');
    Route::post('login', [LoginController::class, 'store'])->middleware('throttle:10,1')->name('login.store');
});

Route::middleware('auth')->group(function () {
    Route::post('logout', [LoginController::class, 'destroy'])->name('logout');

    Route::get('/', DashboardController::class)->name('dashboard');

    Route::resource('categories', CategoryController::class)->only(['index', 'store', 'update']);
    Route::resource('contraceptives', ContraceptiveController::class)->only(['index', 'store', 'update']);
    Route::resource('facilities', FacilityController::class)->only(['index', 'store', 'update']);

    Route::get('batches', [BatchController::class, 'index'])->name('batches.index');
    Route::get('batches/lookup', [BatchController::class, 'lookup'])->name('batches.lookup');

    Route::get('transactions', [StockTransactionController::class, 'index'])->name('transactions.index');
    Route::get('transactions/{transaction}', [StockTransactionController::class, 'show'])->name('transactions.show');
    Route::get('transactions/{transaction}/document', [StockTransactionController::class, 'document'])->name('transactions.document');

    Route::get('stock-in/create', [StockInController::class, 'create'])->name('stock-in.create');
    Route::post('stock-in', [StockInController::class, 'store'])->name('stock-in.store');

    Route::get('stock-out/create', [StockOutController::class, 'create'])->name('stock-out.create');
    Route::post('stock-out', [StockOutController::class, 'store'])->name('stock-out.store');
    Route::get('stock-out/preview', [StockOutController::class, 'preview'])->name('stock-out.preview');

    Route::get('adjustments/create', [AdjustmentController::class, 'create'])->name('adjustments.create');
    Route::post('adjustments', [AdjustmentController::class, 'store'])->name('adjustments.store');

    Route::get('disposals/create', [DisposalController::class, 'create'])->name('disposals.create');
    Route::post('disposals', [DisposalController::class, 'store'])->name('disposals.store');

    Route::prefix('reports')->name('reports.')->group(function () {
        Route::get('stock-card', [ReportController::class, 'stockCard'])->name('stock-card');
        Route::get('stock-card/export', [ReportController::class, 'exportStockCard'])->name('stock-card.export');
        Route::get('mutation', [ReportController::class, 'mutation'])->name('mutation');
        Route::get('mutation/export', [ReportController::class, 'exportMutation'])->name('mutation.export');
    });

    Route::middleware('admin')->group(function () {
        Route::delete('categories/{category}', [CategoryController::class, 'destroy'])->name('categories.destroy');
        Route::delete('contraceptives/{contraceptive}', [ContraceptiveController::class, 'destroy'])->name('contraceptives.destroy');
        Route::delete('facilities/{facility}', [FacilityController::class, 'destroy'])->name('facilities.destroy');

        Route::resource('users', UserController::class)->only(['index', 'store', 'update', 'destroy']);

        Route::prefix('updates')->name('updates.')->group(function () {
            Route::get('/', [UpdateController::class, 'index'])->name('index');
            Route::get('check', [UpdateController::class, 'check'])->name('check');
            Route::get('status', [UpdateController::class, 'status'])->name('status');
            Route::post('/', [UpdateController::class, 'store'])->middleware('throttle:5,1')->name('store');
        });
    });
});
