<?php
namespace App\Modules\Identity\Application;

use App\Modules\Identity\Infrastructure\Models\{ProviderProfile, User};
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

class RegisterUser
{
    public function __construct(private IssueOtp $otp) {}

    public function handle(array $data, ?UploadedFile $document = null): User
    {
        return DB::transaction(function () use ($data, $document) {
            $isProvider = $data['role'] === 'provider';
            $user = User::create([
                'pseudo' => $data['pseudo'], 'email' => $data['email'], 'phone' => $data['phone'],
                'password' => $data['password'], 'role' => $data['role'],
                'status' => $isProvider ? 'pending' : 'active',
                'timezone' => $data['timezone'] ?? 'UTC', 'country_code' => $data['country_code'] ?? null,
            ]);
            if ($isProvider) {
                ProviderProfile::create([
                    'user_id' => $user->id, 'kind' => $data['kind'],
                    'document_path' => $document?->store('documents', 'local'),   // disque prive
                ]);
            }
            $this->otp->handle($user, 'signup');
            return $user;
        });
    }
}
