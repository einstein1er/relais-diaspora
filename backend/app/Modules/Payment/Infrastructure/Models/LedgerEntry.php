<?php
namespace App\Modules\Payment\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\{BelongsTo, HasMany, HasOne};

class LedgerEntry extends Model
{
    protected $table = 'ledger_entries';
    protected $guarded = [];
    public $timestamps = false;

}
