<?php
namespace App\Modules\Identity\Application;

use App\Modules\Identity\Infrastructure\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class VerifyOtp
{
    public function handle(User $user, string $code, string $purpose = 'signup'): bool
    {
        $row = DB::table('otp_codes')->where('user_id', $user->id)->where('purpose', $purpose)
            ->whereNull('used_at')->where('expires_at', '>', now())->latest('id')->first();
        if (! $row || ! Hash::check($code, $row->code_hash)) return false;
        DB::table('otp_codes')->where('id', $row->id)->update(['used_at' => now()]);
        if ($purpose === 'signup') $user->forceFill(['phone_verified_at' => now()])->save();
        return true;
    }
}
