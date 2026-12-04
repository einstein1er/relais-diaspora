<?php
namespace App\Modules\Identity\Application;

use App\Modules\Identity\Infrastructure\Models\{ProviderProfile, User};

class ValidateProvider
{
    public function handle(ProviderProfile $profile, User $manager, bool $approve): ProviderProfile
    {
        $profile->update([
            'validation_status' => $approve ? 'approved' : 'rejected',
            'validated_by' => $manager->id, 'validated_at' => now(),
        ]);
        $profile->user->update(['status' => $approve ? 'active' : 'restricted']);
        return $profile->refresh();
    }
}
