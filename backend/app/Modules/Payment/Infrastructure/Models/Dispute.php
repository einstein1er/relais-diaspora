<?php

namespace App\Modules\Payment\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;

class Dispute extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'payment_id', 'opened_by', 'reason', 'opened_from_state',
        'status', 'decision', 'decided_by', 'decision_note', 'decided_at',
    ];

    protected $casts = ['decided_at' => 'datetime'];
}
