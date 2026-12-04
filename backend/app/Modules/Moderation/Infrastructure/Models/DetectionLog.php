<?php
namespace App\Modules\Moderation\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\{BelongsTo, HasMany, HasOne};

class DetectionLog extends Model
{
    protected $table = 'detection_logs';
    protected $guarded = [];
    public $timestamps = false;
    protected $casts = ['reasons'=>'array'];

}
