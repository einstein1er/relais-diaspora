<?php

use App\Modules\Backoffice\Http\Controllers\ActivityController;
use App\Modules\Backoffice\Http\Controllers\AdminUserController;
use App\Modules\Backoffice\Http\Controllers\CommissionController;
use App\Modules\Backoffice\Http\Controllers\CustomServiceController;
use App\Modules\Backoffice\Http\Controllers\NotificationController;
use App\Modules\Backoffice\Http\Controllers\ProviderController;
use App\Modules\Backoffice\Http\Controllers\ReviewController;
use App\Modules\Backoffice\Http\Controllers\SubscriptionController;
use App\Modules\Backoffice\Http\Controllers\TariffController;
use App\Modules\Backoffice\Http\Controllers\WalletController;
use App\Modules\Backoffice\Http\Middleware\PermMiddleware;
use App\Modules\Backoffice\Http\Middleware\RoleMiddleware;
use Illuminate\Support\Facades\Route;

$role = RoleMiddleware::class;
$perm = PermMiddleware::class;

Route::prefix('v1')->middleware('auth:sanctum')->group(function () use ($role, $perm) {
    // 1. Comptes (admin uniquement)
    Route::middleware("$role:admin")->prefix('admin/users')->group(function () {
        Route::get('/', [AdminUserController::class, 'index']);
        Route::post('/', [AdminUserController::class, 'store']);
        Route::put('{id}/status', [AdminUserController::class, 'status']);
        Route::put('{id}/role', [AdminUserController::class, 'role']);
        Route::put('{id}/permissions', [AdminUserController::class, 'permissions']);
    });

    // 2. Portefeuille & finances
    Route::get('wallet', [WalletController::class, 'show']);
    Route::post('wallet/withdrawals', [WalletController::class, 'withdraw'])->middleware("$role:provider");
    Route::get('admin/withdrawals', [WalletController::class, 'adminIndex'])->middleware("$perm:withdrawals");
    Route::post('admin/withdrawals/{id}/decision', [WalletController::class, 'decide'])->middleware("$perm:withdrawals");
    Route::get('admin/finance', [WalletController::class, 'finance'])->middleware("$perm:finance");

    // 3. Courses & tarifs
    Route::get('tariffs', [TariffController::class, 'index']);
    Route::get('tariffs/history', [TariffController::class, 'history'])->middleware("$perm:tariffs");
    Route::put('tariffs/{vehicle}', [TariffController::class, 'update'])->middleware("$perm:tariffs");
    Route::post('rides/estimate', [TariffController::class, 'estimate']);

    // 4. Commissions, abonnement, journal
    Route::get('commissions', [CommissionController::class, 'show'])->middleware("$perm:commissions");
    Route::put('commissions', [CommissionController::class, 'update'])->middleware("$perm:commissions");
    Route::get('subscription', [SubscriptionController::class, 'show']);
    Route::post('subscription/renew', [SubscriptionController::class, 'renew']);
    Route::get('activity', [ActivityController::class, 'index'])->middleware("$perm:activity");

    // 5. Services personnalises
    Route::get('custom-services/me', [CustomServiceController::class, 'mine']);
    Route::post('custom-services', [CustomServiceController::class, 'store'])->middleware("$role:client");
    Route::get('custom-services', [CustomServiceController::class, 'index'])->middleware("$perm:custom_services");
    Route::post('custom-services/{id}/messages', [CustomServiceController::class, 'message']);
    Route::post('custom-services/{id}/decision', [CustomServiceController::class, 'decision'])->middleware("$perm:custom_services");

    // 6. Notifications
    Route::get('notifications', [NotificationController::class, 'index']);
    Route::post('notifications/read-all', [NotificationController::class, 'readAll']);

    // 7. Presence intervenant
    Route::get('providers/me', [ProviderController::class, 'me'])->middleware("$role:provider");
    Route::put('providers/me/activity', [ProviderController::class, 'setActivity'])->middleware("$role:provider");
    Route::get('providers', [ProviderController::class, 'index']);

    // 8. Avis
    Route::post('missions/{id}/review', [ReviewController::class, 'store'])->middleware("$role:client");
});
