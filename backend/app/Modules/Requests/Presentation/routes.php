<?php
use App\Modules\Requests\Presentation\Controllers\{RequestController, OfferController, MissionController};
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->group(function () {
    Route::get('requests', [RequestController::class, 'index']);
    Route::post('requests', [RequestController::class, 'store']);
    Route::get('requests/{request}', [RequestController::class, 'show']);
    Route::post('requests/{request}/offers', [OfferController::class, 'store']);
    Route::get('requests/{request}/offers', [OfferController::class, 'index']);
    Route::post('offers/{offer}/accept', [OfferController::class, 'accept']);

    Route::get('missions', [MissionController::class, 'index']);
    Route::get('missions/{mission}', [MissionController::class, 'show']);
    Route::post('missions/{mission}/steps', [MissionController::class, 'declareStep']);
    Route::post('missions/{mission}/deliver', [MissionController::class, 'deliver']);
    Route::post('missions/{mission}/cancel', [MissionController::class, 'cancel']);
    Route::get('proofs/{proof}', [MissionController::class, 'proof']);
});
