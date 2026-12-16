<?php
namespace App\Shared\Support;

use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

final class JsonErrors
{
    public static function register(Exceptions $exceptions): void
    {
        $exceptions->shouldRenderJsonWhen(fn (Request $r, Throwable $e) => $r->is('api/*') || $r->expectsJson());

        $exceptions->render(function (Throwable $e, Request $r) {
            if (! $r->is('api/*')) return null;

            if ($e instanceof ValidationException) {
                return response()->json(['message' => 'Données invalides', 'errors' => $e->errors()], 422);
            }
            if ($e instanceof AuthenticationException) {
                return response()->json(['message' => 'Non authentifié'], 401);
            }
            if ($e instanceof HttpExceptionInterface) {
                $status = $e->getStatusCode();
                $msg = match ($status) {
                    403 => 'Accès interdit',
                    404 => 'Ressource introuvable',
                    429 => 'Trop de requêtes, réessayez plus tard',
                    default => $e->getMessage() ?: 'Erreur',
                };
                return response()->json(['message' => $msg], $status);
            }

            Log::error('Erreur serveur API', [
                'exception' => $e::class, 'message' => $e->getMessage(),
                'url' => $r->fullUrl(), 'user_id' => $r->user()?->id,
            ]);
            return response()->json(['message' => 'Erreur serveur'], 500);
        });
    }
}
