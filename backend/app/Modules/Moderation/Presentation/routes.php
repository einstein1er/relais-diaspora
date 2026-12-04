<?php
use App\Modules\Moderation\Presentation\Controllers\{AlertController, DisputeController};
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'role:manager,admin'])->group(function () {
    Route::get('alerts', [AlertController::class, 'index']);
    Route::post('alerts/{alert}/handle', [AlertController::class, 'handle']);
    Route::post('users/{user}/restore', [AlertController::class, 'restore']);
    Route::get('disputes', [DisputeController::class, 'index']);
    Route::post('disputes/{dispute}/resolve', [DisputeController::class, 'resolve']);
});
