<?php

namespace App\Modules\Backoffice\Http\Controllers;

use App\Modules\Backoffice\Support\Util;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use App\Modules\Backoffice\Http\Requests\StoreUserRequest;
use App\Modules\Backoffice\Http\Requests\UpdateStatusRequest;
use App\Modules\Backoffice\Http\Requests\UpdateRoleRequest;
use App\Modules\Backoffice\Http\Requests\UpdatePermissionsRequest;

class AdminUserController extends Controller
{

    public function index()
    {
        $rows = DB::table('users')->orderByDesc('id')
            ->get(['id', 'pseudo', 'email', 'phone', 'role', 'status', 'permissions', 'created_at'])
            ->map(function ($u) {
                $u->permissions = $u->permissions ? json_decode($u->permissions, true) : [];
                return $u;
            });
        return response()->json(['data' => $rows]);
    }

    public function store(StoreUserRequest $r)
    {
        $d = $r->validated();
        $id = DB::table('users')->insertGetId([
            'pseudo' => $d['pseudo'], 'email' => $d['email'], 'password' => Hash::make($d['password']),
            'role' => $d['role'], 'status' => 'active', 'phone' => $d['phone'] ?? '',
            'permissions' => $d['role'] === 'manager' ? json_encode([]) : null,
            'created_at' => now(), 'updated_at' => now(),
        ]);
        Util::log($r->user()->id, 'user_created', ['target' => $id, 'role' => $d['role']]);
        return response()->json(['id' => $id, 'pseudo' => $d['pseudo'], 'email' => $d['email'], 'role' => $d['role'], 'status' => 'active'], 201);
    }

    private function target($id)
    {
        $u = DB::table('users')->where('id', $id)->first();
        abort_unless($u, 404, 'Utilisateur introuvable');
        abort_if((string) $u->role === 'admin', 403, 'Compte admin protege');
        return $u;
    }

    public function status(UpdateStatusRequest $r, $id)
    {
        $this->target($id);
        DB::table('users')->where('id', $id)->update(['status' => $r->validated()['status'], 'updated_at' => now()]);
        Util::log($r->user()->id, 'user_status_changed', ['target' => (int) $id, 'status' => $r->validated()['status']]);
        return response()->json(['id' => (int) $id, 'status' => $r->validated()['status']]);
    }

    public function role(UpdateRoleRequest $r, $id)
    {
        $this->target($id);
        $role = $r->validated()['role'];
        $upd = ['role' => $role, 'updated_at' => now()];
        if ($role !== 'manager') {
            $upd['permissions'] = null;
        }
        DB::table('users')->where('id', $id)->update($upd);
        Util::log($r->user()->id, 'user_role_changed', ['target' => (int) $id, 'role' => $role]);
        return response()->json(['id' => (int) $id, 'role' => $role]);
    }

    public function permissions(UpdatePermissionsRequest $r, $id)
    {
        $u = $this->target($id);
        abort_unless((string) $u->role === 'manager', 422, 'Permissions reservees aux managers');
        $p = array_values(array_unique($r->validated()['permissions']));
        DB::table('users')->where('id', $id)->update(['permissions' => json_encode($p), 'updated_at' => now()]);
        Util::log($r->user()->id, 'permissions_updated', ['target' => (int) $id, 'permissions' => $p]);
        return response()->json(['id' => (int) $id, 'permissions' => $p]);
    }

}
