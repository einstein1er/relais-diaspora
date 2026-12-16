<?php

namespace App\Modules\Backoffice\Http\Middleware;

use App\Modules\Backoffice\Support\Util;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PermMiddleware
{
    public function handle(Request $request, Closure $next, string $rubric)
    {
        $u = $request->user();
        if (!$u) {
            return response()->json(['message' => 'Unauthenticated'], 401);
        }
        $role = Util::role($u);
        if ($role === 'admin') {
            return $next($request);
        }
        if ($role === 'manager') {
            $p = json_decode((string) DB::table('users')->where('id', $u->id)->value('permissions'), true) ?: [];
            if (in_array($rubric, $p, true)) {
                return $next($request);
            }
        }
        return response()->json(['message' => 'Forbidden'], 403);
    }
}
