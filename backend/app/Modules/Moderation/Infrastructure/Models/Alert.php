<?php

namespace App\Modules\Moderation\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;

class Alert extends Model
{
    public $timestamps = false;

    protected $fillable = ['detection_log_id', 'user_id', 'type', 'status', 'handled_by', 'handled_at'];

    protected $casts = ['handled_at' => 'datetime'];
}
