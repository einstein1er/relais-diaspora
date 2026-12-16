<?php

namespace App\Modules\Moderation\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;

class DetectionLog extends Model
{
    public $timestamps = false;

    protected $fillable = ['user_id', 'mission_id', 'source', 'score', 'decision', 'reasons'];

    protected $casts = ['reasons' => 'array'];
}
