<?php

namespace App\Modules\Requests\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Request extends Model
{
    protected $fillable = [
        'client_id', 'type', 'title', 'description',
        'location_text', 'address_private', 'budget_cap_xof',
        'deadline_at', 'period_start', 'period_end', 'details', 'state',
    ];

    protected $casts = [
        'details' => 'array',
        'budget_cap_xof' => 'integer',
        'deadline_at' => 'datetime',
    ];

    public function client(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Identity\Infrastructure\Models\User::class, 'client_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(RequestItem::class, 'request_id');
    }

    public function offers(): HasMany
    {
        return $this->hasMany(Offer::class, 'request_id');
    }
}
