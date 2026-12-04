<?php
namespace App\Modules\Requests\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\{BelongsTo, HasMany, HasOne};

class Mission extends Model
{
    protected $table = 'missions';
    protected $guarded = [];
    protected $casts = ['state'=>\App\Modules\Requests\Domain\MissionState::class,'delivery_code_used_at'=>'datetime'];
    protected $hidden = ['delivery_code_hash','delivery_code_enc'];
    public function request(): BelongsTo { return $this->belongsTo(Request::class); }
    public function offer(): BelongsTo { return $this->belongsTo(Offer::class); }
    public function client(): BelongsTo { return $this->belongsTo(\App\Modules\Identity\Infrastructure\Models\User::class, 'client_id'); }
    public function provider(): BelongsTo { return $this->belongsTo(\App\Modules\Identity\Infrastructure\Models\User::class, 'provider_id'); }
    public function steps(): HasMany { return $this->hasMany(MissionStep::class); }
    public function payment(): HasOne { return $this->hasOne(\App\Modules\Payment\Infrastructure\Models\Payment::class); }
    public function messages(): HasMany { return $this->hasMany(\App\Modules\Messaging\Infrastructure\Models\Message::class); }
}
