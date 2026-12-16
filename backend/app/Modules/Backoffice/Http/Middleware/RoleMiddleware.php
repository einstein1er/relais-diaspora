<?php

namespace App\Modules\Backoffice\Http\Middleware;

use App\Modules\Backoffice\Support\Util;
use Closure;
use Illuminate\Http\Request;

class RoleMiddleware
{
    public function handle(Request $request, Closure $next, ...$roles)
    {
        $u = $request->user();
        if (!$u || !in_array(Util::role($u), $roles, true)) {
            return response()->json(['message' => 'Forbidden'], 403);
        }
        return $next($request);
    }
}
