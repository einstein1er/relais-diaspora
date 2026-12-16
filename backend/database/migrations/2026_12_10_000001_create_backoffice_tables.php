<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            if (!Schema::hasColumn('users', 'permissions')) $t->json('permissions')->nullable();
            if (!Schema::hasColumn('users', 'activity')) $t->string('activity', 20)->default('offline');
            if (!Schema::hasColumn('users', 'is_online')) $t->boolean('is_online')->default(false);
        });

        if (!Schema::hasTable('commission_configs')) {
            Schema::create('commission_configs', function (Blueprint $t) {
                $t->id();
                $t->decimal('platform_pct', 5, 2)->default(10);
                $t->decimal('provider_pct', 5, 2)->default(90);
                $t->timestamps();
            });
            DB::table('commission_configs')->insert(['platform_pct' => 10, 'provider_pct' => 90, 'created_at' => now(), 'updated_at' => now()]);
        }

        if (!Schema::hasTable('subscriptions')) {
            Schema::create('subscriptions', function (Blueprint $t) {
                $t->id();
                $t->unsignedBigInteger('user_id')->unique();
                $t->string('status', 20)->default('trial');
                $t->timestamp('trial_ends_at')->nullable();
                $t->timestamp('starts_at')->nullable();
                $t->timestamp('ends_at')->nullable();
                $t->timestamps();
            });
        }

        if (!Schema::hasTable('withdrawals')) {
            Schema::create('withdrawals', function (Blueprint $t) {
                $t->id();
                $t->unsignedBigInteger('user_id')->index();
                $t->unsignedBigInteger('amount_xof');
                $t->string('status', 20)->default('pending');
                $t->text('note')->nullable();
                $t->unsignedBigInteger('decided_by')->nullable();
                $t->timestamp('decided_at')->nullable();
                $t->timestamps();
            });
        }

        if (!Schema::hasTable('tariffs')) {
            Schema::create('tariffs', function (Blueprint $t) {
                $t->id();
                $t->string('vehicle', 30)->unique();
                $t->string('label', 60);
                $t->unsignedInteger('pickup_min');
                $t->unsignedInteger('pickup_max');
                $t->unsignedInteger('pickup');
                $t->unsignedInteger('perkm_min');
                $t->unsignedInteger('perkm_max');
                $t->unsignedInteger('perkm');
                $t->boolean('enabled')->default(true);
                $t->timestamps();
            });
            $n = now();
            DB::table('tariffs')->insert([
                ['vehicle' => 'zemidjan', 'label' => 'Zemidjan', 'pickup_min' => 200, 'pickup_max' => 500, 'pickup' => 300, 'perkm_min' => 100, 'perkm_max' => 250, 'perkm' => 150, 'enabled' => true, 'created_at' => $n, 'updated_at' => $n],
                ['vehicle' => 'kekeh', 'label' => 'Kekeh', 'pickup_min' => 300, 'pickup_max' => 600, 'pickup' => 400, 'perkm_min' => 150, 'perkm_max' => 300, 'perkm' => 200, 'enabled' => true, 'created_at' => $n, 'updated_at' => $n],
                ['vehicle' => 'taxi', 'label' => 'Taxi', 'pickup_min' => 500, 'pickup_max' => 1200, 'pickup' => 800, 'perkm_min' => 200, 'perkm_max' => 500, 'perkm' => 300, 'enabled' => true, 'created_at' => $n, 'updated_at' => $n],
            ]);
        }

        if (!Schema::hasTable('tariff_history')) {
            Schema::create('tariff_history', function (Blueprint $t) {
                $t->id();
                $t->string('vehicle', 30);
                $t->string('field', 30);
                $t->string('old_value', 30)->nullable();
                $t->string('new_value', 30)->nullable();
                $t->unsignedBigInteger('changed_by')->nullable();
                $t->timestamps();
            });
        }

        if (!Schema::hasTable('custom_services')) {
            Schema::create('custom_services', function (Blueprint $t) {
                $t->id();
                $t->unsignedBigInteger('user_id')->index();
                $t->text('description');
                $t->string('status', 20)->default('open');
                $t->unsignedBigInteger('price_xof')->nullable();
                $t->text('decision_note')->nullable();
                $t->unsignedBigInteger('decided_by')->nullable();
                $t->timestamps();
            });
        }

        if (!Schema::hasTable('custom_service_messages')) {
            Schema::create('custom_service_messages', function (Blueprint $t) {
                $t->id();
                $t->unsignedBigInteger('custom_service_id')->index();
                $t->unsignedBigInteger('user_id');
                $t->text('text');
                $t->timestamps();
            });
        }

        if (!Schema::hasTable('app_notifications')) {
            Schema::create('app_notifications', function (Blueprint $t) {
                $t->id();
                $t->unsignedBigInteger('user_id')->index();
                $t->string('type', 40);
                $t->string('title');
                $t->text('body')->nullable();
                $t->string('link')->nullable();
                $t->boolean('read')->default(false);
                $t->timestamps();
            });
        }

        if (!Schema::hasTable('activity_log')) {
            Schema::create('activity_log', function (Blueprint $t) {
                $t->id();
                $t->unsignedBigInteger('user_id')->nullable()->index();
                $t->string('action', 50)->index();
                $t->json('meta')->nullable();
                $t->timestamps();
            });
        }
    }

    public function down(): void
    {
        foreach (['activity_log', 'app_notifications', 'custom_service_messages', 'custom_services', 'tariff_history', 'tariffs', 'withdrawals', 'subscriptions', 'commission_configs'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
