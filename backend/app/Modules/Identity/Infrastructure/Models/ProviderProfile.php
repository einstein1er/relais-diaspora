<?php
namespace App\Modules\Identity\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\{BelongsTo, HasMany, HasOne};

class ProviderProfile extends Model
{
    protected $table = 'provider_profiles';
    protected $guarded = [];

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
