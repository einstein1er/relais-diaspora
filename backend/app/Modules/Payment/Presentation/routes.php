<?php
use App\Modules\Payment\Presentation\Controllers\{PaymentController, WebhookController, SimulatorController};
use Illuminate\Support\Facades\Route;

Route::post('webhooks/psp', WebhookController::class);   // signe HMAC, sans jeton utilisateur

Route::middleware(['auth:sanctum', 'throttle:payment'])->group(function () {
    Route::post('payments', [PaymentController::class, 'store']);
    Route::get('payments/{payment}', [PaymentController::class, 'show']);
    Route::post('payments/{payment}/confirm', [PaymentController::class, 'confirm']);
    Route::post('payments/{payment}/dispute', [PaymentController::class, 'dispute']);
    if (! app()->isProduction()) {
        Route::post('simulator/{payment}/{outcome}', SimulatorController::class);   // success|failure|late|replay
    }
});
