<?php
namespace App\Modules\Requests\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\{BelongsTo, HasMany, HasOne};

class Request extends Model
{
    protected $table = 'requests';
    protected $guarded = [];
    protected $casts = ['details'=>'array','deadline_at'=>'datetime'];
    public function client(): BelongsTo { return $this->belongsTo(\App\Modules\Identity\Infrastructure\Models\User::class, 'client_id'); }
    public function items(): HasMany { return $this->hasMany(RequestItem::class); }
    public function offers(): HasMany { return $this->hasMany(Offer::class); }
    public function mission(): HasOne { return $this->hasOne(Mission::class); }
}
