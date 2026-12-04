<?php
namespace App\Modules\Identity\Presentation\Middleware;

use Closure;
use Illuminate\Http\Request;

class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles)
    {
        abort_unless($request->user() && in_array($request->user()->role, $roles, true), 403, 'Acces interdit');
        return $next($request);
    }
}
