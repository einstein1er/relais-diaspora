<?php
namespace App\Modules\Requests\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\{BelongsTo, HasMany, HasOne};

class Proof extends Model
{
    protected $table = 'proofs';
    protected $guarded = [];
    public $timestamps = false;

}
