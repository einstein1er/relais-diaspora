<?php
namespace App\Modules\Requests\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\{BelongsTo, HasMany, HasOne};

class Offer extends Model
{
    protected $table = 'offers';
    protected $guarded = [];

    public function request(): BelongsTo { return $this->belongsTo(Request::class); }
    public function provider(): BelongsTo { return $this->belongsTo(\App\Modules\Identity\Infrastructure\Models\User::class, 'provider_id'); }
}
