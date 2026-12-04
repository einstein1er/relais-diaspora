<?php
namespace App\Modules\Identity\Infrastructure\Models;

use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, Notifiable;

    protected $table = 'users';
    protected $fillable = ['pseudo','email','phone','password','role','status','locale','timezone','country_code'];
    protected $hidden = ['password','remember_token','email','phone'];   // jamais exposes
    protected $casts = ['password' => 'hashed'];

    public function providerProfile(): HasOne { return $this->hasOne(ProviderProfile::class); }
    public function isRole(string ...$roles): bool { return in_array($this->role, $roles, true); }
    public function isApprovedProvider(): bool
    {
        return $this->role === 'provider' && $this->providerProfile?->validation_status === 'approved';
    }
}
