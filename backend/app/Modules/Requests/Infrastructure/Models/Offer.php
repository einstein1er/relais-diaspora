<?php

namespace App\Modules\Requests\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Offer extends Model
{
    protected $fillable = [
        'request_id', 'provider_id', 'price_xof',
        'delay_hours', 'message', 'status',
    ];

    protected $attributes = [
        'price_xof' => 0,
        'delay_hours' => 0,
        'status' => 'pending',
    ];

    protected $casts = [
        'price_xof' => 'integer',
        'delay_hours' => 'integer',
    ];

    public function request(): BelongsTo
    {
        return $this->belongsTo(Request::class, 'request_id');
    }

    public function provider(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Identity\Infrastructure\Models\User::class, 'provider_id');
    }
}
