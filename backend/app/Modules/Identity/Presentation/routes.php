<?php
use App\Modules\Identity\Presentation\Controllers\{AuthController, ProviderValidationController};
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:login');
    Route::post('otp/verify', [AuthController::class, 'verifyOtp'])->middleware(['auth:sanctum', 'throttle:otp']);
    Route::post('logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
    Route::get('me', [AuthController::class, 'me'])->middleware('auth:sanctum');
});

Route::middleware(['auth:sanctum', 'role:manager,admin'])->prefix('providers')->group(function () {
    Route::get('pending', [ProviderValidationController::class, 'pending']);
    Route::post('{profile}/approve', [ProviderValidationController::class, 'approve']);
    Route::post('{profile}/reject', [ProviderValidationController::class, 'reject']);
});
