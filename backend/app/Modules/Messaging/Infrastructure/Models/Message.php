<?php
namespace App\Modules\Messaging\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\{BelongsTo, HasMany, HasOne};

class Message extends Model
{
    protected $table = 'messages';
    protected $guarded = [];
    public $timestamps = false;
    protected $casts = ['was_masked'=>'boolean','created_at'=>'datetime'];
    public function sender(): BelongsTo { return $this->belongsTo(\App\Modules\Identity\Infrastructure\Models\User::class, 'sender_id'); }
}
