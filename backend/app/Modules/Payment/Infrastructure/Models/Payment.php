<?php
namespace App\Modules\Payment\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\{BelongsTo, HasMany, HasOne};

class Payment extends Model
{
    protected $table = 'payments';
    protected $guarded = [];
    protected $casts = ['state'=>\App\Modules\Payment\Domain\PaymentState::class];
    public function mission(): BelongsTo { return $this->belongsTo(\App\Modules\Requests\Infrastructure\Models\Mission::class); }
    public function ledger(): HasMany { return $this->hasMany(LedgerEntry::class); }
}
