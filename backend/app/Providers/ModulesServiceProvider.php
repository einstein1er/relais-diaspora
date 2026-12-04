<?php
namespace App\Providers;

use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Requests\Infrastructure\Models\Mission;
use App\Modules\Requests\Infrastructure\Policies\MissionPolicy;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use App\Modules\Payment\Application\RefundOnCancel;
use App\Shared\Events\MissionCancelled;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

class ModulesServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Gate::policy(Mission::class, MissionPolicy::class);
        Event::listen(MissionCancelled::class, [RefundOnCancel::class, 'handle']);

        $key = fn (Request $r) => $r->user()?->id ?: $r->ip();
        RateLimiter::for('login',   fn (Request $r) => Limit::perMinute(5)->by($r->ip().'|'.$r->input('email')));
        RateLimiter::for('otp',     fn (Request $r) => Limit::perMinute(5)->by($key($r)));
        RateLimiter::for('chat',    fn (Request $r) => Limit::perMinute(30)->by($key($r)));
        RateLimiter::for('payment', fn (Request $r) => Limit::perMinute(10)->by($key($r)));

        Route::prefix('api/v1')->middleware('api')->group(function () {
            foreach (['Identity','Requests','Messaging','Moderation','Payment'] as $m) {
                require app_path("Modules/$m/Presentation/routes.php");
            }
        });
    }
}
