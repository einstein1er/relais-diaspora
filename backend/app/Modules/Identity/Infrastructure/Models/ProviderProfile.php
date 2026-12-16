<?php

namespace App\Modules\Identity\Infrastructure\Models;

use Illuminate\Database\Eloquent\Model;

class ProviderProfile extends Model
{
    protected $fillable = [
        'user_id', 'kind', 'documents',
        'validated_by', 'validated_at', 'rejection_reason',
    ];

    protected $attributes = [
        'kind' => 'individual',
    ];

    protected function casts(): array
    {
        return [
            'documents' => 'array',
            'validated_at' => 'datetime',
        ];
    }
}
