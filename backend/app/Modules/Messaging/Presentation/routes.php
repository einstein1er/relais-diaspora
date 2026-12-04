<?php
use App\Modules\Messaging\Presentation\Controllers\{MessageController, CallTokenController};
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->group(function () {
    Route::get('missions/{mission}/messages', [MessageController::class, 'index']);
    Route::post('missions/{mission}/messages', [MessageController::class, 'store'])->middleware('throttle:chat');
    Route::post('missions/{mission}/call-token', [CallTokenController::class, 'issue'])->middleware('throttle:chat');
});
