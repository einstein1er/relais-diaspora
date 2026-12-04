<?php
namespace App\Modules\Moderation\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\{BelongsTo, HasMany, HasOne};

class Alert extends Model
{
    protected $table = 'alerts';
    protected $guarded = [];
    public $timestamps = false;
    public function user(): BelongsTo { return $this->belongsTo(\App\Modules\Identity\Infrastructure\Models\User::class); }
}
