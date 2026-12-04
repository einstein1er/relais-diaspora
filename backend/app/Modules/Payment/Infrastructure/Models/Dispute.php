<?php
namespace App\Modules\Payment\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\{BelongsTo, HasMany, HasOne};

class Dispute extends Model
{
    protected $table = 'disputes';
    protected $guarded = [];
    public $timestamps = false;
    public function payment(): BelongsTo { return $this->belongsTo(Payment::class); }
}
