<?php
namespace Database\Seeders;

use App\Modules\Identity\Infrastructure\Models\ProviderProfile;
use App\Modules\Identity\Infrastructure\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $mk = fn ($pseudo, $role, $i, $status = 'active') => User::updateOrCreate(['email' => "$pseudo@demo.test"], [
            'pseudo' => $pseudo, 'phone' => '+2289000000'.$i, 'password' => 'password123',
            'role' => $role, 'status' => $status, 'timezone' => $role === 'client' ? 'America/Toronto' : 'Africa/Lome',
            'country_code' => $role === 'client' ? 'CA' : 'TG',
        ]);
        $mk('akouvi', 'client', 1);
        $mk('manager', 'manager', 2);
        $mk('admin', 'admin', 3);
        $koffi = $mk('koffi', 'provider', 4);
        ProviderProfile::updateOrCreate(['user_id' => $koffi->id], ['kind' => 'courier', 'validation_status' => 'approved']);
        $new = $mk('ama', 'provider', 5, 'pending');
        ProviderProfile::updateOrCreate(['user_id' => $new->id], ['kind' => 'courier', 'validation_status' => 'pending']);

        foreach (['recidive_count' => 3, 'recidive_days' => 7, 'dispute_delay_h' => 72] as $k => $v) {
            DB::table('settings')->updateOrInsert(['key' => $k], ['value' => $v]);
        }
    }
}
