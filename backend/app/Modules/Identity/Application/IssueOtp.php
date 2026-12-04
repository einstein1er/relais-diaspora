<?php
namespace App\Modules\Identity\Application;

use App\Modules\Identity\Infrastructure\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/** OTP SIMULE : code fixe en dev (config payment.otp_fixed). Aucun SMS reel. */
class IssueOtp
{
    public function handle(User $user, string $purpose): void
    {
        DB::table('otp_codes')->insert([
            'user_id' => $user->id, 'purpose' => $purpose,
            'code_hash' => Hash::make(config('payment.otp_fixed')),
            'expires_at' => now()->addMinutes(10), 'created_at' => now(), 'updated_at' => now(),
        ]);
    }
}
