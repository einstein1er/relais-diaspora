<?php
namespace App\Modules\Moderation\Presentation\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Moderation\Application\ResolveDispute;
use App\Modules\Payment\Infrastructure\Models\Dispute;
use DomainException;
use Illuminate\Http\Request;

class DisputeController extends Controller
{
    public function index()
    {
        return Dispute::where('status', 'open')->latest('created_at')->get();
    }
    public function resolve(Request $r, Dispute $dispute, ResolveDispute $uc)
    {
        $d = $r->validate(['decision' => 'required|in:pay,refund', 'note' => 'nullable|string|max:500']);
        try { return $uc->handle($r->user(), $dispute, $d['decision'], $d['note'] ?? null); }
        catch (DomainException $e) { return response()->json(['message' => $e->getMessage()], 422); }
    }
}
