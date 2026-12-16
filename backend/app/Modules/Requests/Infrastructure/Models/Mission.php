<?php

namespace App\Modules\Requests\Infrastructure\Models;

use App\Modules\Requests\Domain\MissionState;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Mission extends Model
{
    protected $fillable = [
        'request_id', 'offer_id', 'client_id', 'provider_id',
        'state', 'delivery_code_hash', 'delivery_code_enc',
        'delivery_code_used_at', 'closed_at',
    ];

    protected $casts = [
        'state' => MissionState::class,
        'delivery_code_used_at' => 'datetime',
        'closed_at' => 'datetime',
    ];

    protected static function booted(): void
    {
        static::creating(function ($mission) {
            if (empty($mission->delivery_code_hash) || empty($mission->delivery_code_enc)) {
                $code = bin2hex(random_bytes(4));
                $mission->delivery_code_hash = hash('sha256', $code);
                $mission->delivery_code_enc = encrypt($code);
            }
        });
    }

    public function request(): BelongsTo
    {
        return $this->belongsTo(Request::class, 'request_id');
    }

    public function offer(): BelongsTo
    {
        return $this->belongsTo(Offer::class, 'offer_id');
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Identity\Infrastructure\Models\User::class, 'client_id');
    }

    public function provider(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Identity\Infrastructure\Models\User::class, 'provider_id');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(\App\Modules\Messaging\Infrastructure\Models\Message::class, 'mission_id');
    }

    public function steps(): HasMany
    {
        return $this->hasMany(MissionStep::class, 'mission_id');
    }

    public function payment(): HasOne
    {
        return $this->hasOne(\App\Modules\Payment\Infrastructure\Models\Payment::class, 'mission_id');
    }
}
