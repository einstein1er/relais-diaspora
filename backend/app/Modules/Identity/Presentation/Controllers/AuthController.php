<?php
namespace App\Modules\Identity\Presentation\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Identity\Application\{RegisterUser, VerifyOtp};
use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Identity\Presentation\Requests\RegisterRequest;
use App\Modules\Identity\Presentation\Resources\UserSelfResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function register(RegisterRequest $r, RegisterUser $uc)
    {
        $user = $uc->handle($r->validated(), $r->file('document'));
        return response()->json([
            'user' => new UserSelfResource($user),
            'token' => $user->createToken('web')->plainTextToken,
            'message' => 'Compte cree. Saisissez le code OTP simule.',
        ], 201);
    }

    public function login(Request $r)
    {
        $data = $r->validate(['email' => 'required|email', 'password' => 'required|string']);
        $user = User::where('email', $data['email'])->first();
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Identifiants invalides'], 422);
        }
        return ['user' => new UserSelfResource($user), 'token' => $user->createToken('web')->plainTextToken];
    }

    public function verifyOtp(Request $r, VerifyOtp $uc)
    {
        $data = $r->validate(['code' => 'required|string|size:6']);
        abort_unless($uc->handle($r->user(), $data['code']), 422, 'Code invalide ou expire');
        return ['verified' => true];
    }

    public function logout(Request $r)
    {
        $r->user()->currentAccessToken()->delete();   // jeton revocable
        return response()->noContent();
    }

    public function me(Request $r) { return new UserSelfResource($r->user()); }
}
