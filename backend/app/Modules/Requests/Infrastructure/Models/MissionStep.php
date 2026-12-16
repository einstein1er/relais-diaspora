<?php
namespace App\Modules\Requests\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\{BelongsTo, HasMany, HasOne};

class MissionStep extends Model
{
    protected $table = 'mission_steps';
    protected $guarded = [];
    public $timestamps = false;
    protected $casts = ['created_at'=>'datetime'];
    public function proofs(): HasMany { return $this->hasMany(Proof::class, 'step_id'); }
}
