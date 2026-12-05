<?php

namespace App\Modules\Payment\Infrastructure\Models;

use App\Modules\Payment\Domain\PaymentState;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Payment extends Model
{
    protected $fillable = [
        'mission_id', 'amount_xof', 'state', 'idempotency_key',
        'psp_reference', 'payout_sent_at', 'closed_at',
    ];

    protected $casts = [
        'state' => PaymentState::class,
        'payout_sent_at' => 'datetime',
        'closed_at' => 'datetime',
    ];

    public function mission(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Requests\Infrastructure\Models\Mission::class, 'mission_id');
    }

    public function ledger(): HasMany
    {
        return $this->hasMany(LedgerEntry::class, 'payment_id');
    }
}
