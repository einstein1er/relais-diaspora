<?php
namespace App\Modules\Requests\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\{BelongsTo, HasMany, HasOne};

class RequestItem extends Model
{
    protected $table = 'request_items';
    protected $guarded = [];
    public $timestamps = false;
    public function request(): BelongsTo { return $this->belongsTo(Request::class); }
}
