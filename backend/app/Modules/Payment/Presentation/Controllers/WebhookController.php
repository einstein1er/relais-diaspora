<?php
namespace App\Modules\Payment\Presentation\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Payment\Application\HandlePspWebhook;
use DomainException;
use Illuminate\Http\Request;

class WebhookController extends Controller
{
    public function __invoke(Request $r, HandlePspWebhook $uc)
    {
        try {
            $status = $uc->handle($r->getContent(), (string) $r->header('X-Signature', ''), (int) $r->header('X-Timestamp', 0));
        } catch (DomainException $e) { return response()->json(['message' => $e->getMessage()], 401); }
        return response()->json(['status' => $status]);
    }
}
