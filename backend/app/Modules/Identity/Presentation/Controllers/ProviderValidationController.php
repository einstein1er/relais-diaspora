<?php
namespace App\Modules\Identity\Presentation\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Identity\Application\ValidateProvider;
use App\Modules\Identity\Infrastructure\Models\ProviderProfile;
use Illuminate\Http\Request;

class ProviderValidationController extends Controller
{
    public function pending()
    {
        return ProviderProfile::with('user:id,pseudo')->where('validation_status', 'pending')->get()
            ->map(fn ($p) => ['id' => $p->id, 'pseudo' => $p->user->pseudo, 'kind' => $p->kind, 'has_document' => (bool) $p->document_path]);
    }
    public function approve(Request $r, ProviderProfile $profile, ValidateProvider $uc)
    {
        return $uc->handle($profile, $r->user(), true)->only(['id', 'validation_status']);
    }
    public function reject(Request $r, ProviderProfile $profile, ValidateProvider $uc)
    {
        return $uc->handle($profile, $r->user(), false)->only(['id', 'validation_status']);
    }
}
