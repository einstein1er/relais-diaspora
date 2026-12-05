<?php

namespace App\Modules\Messaging\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Message extends Model
{
    public $timestamps = false;

    protected $fillable = ['mission_id', 'sender_id', 'body', 'was_masked'];

    protected $casts = ['was_masked' => 'boolean'];

    public function mission(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Requests\Infrastructure\Models\Mission::class, 'mission_id');
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Identity\Infrastructure\Models\User::class, 'sender_id');
    }
}
