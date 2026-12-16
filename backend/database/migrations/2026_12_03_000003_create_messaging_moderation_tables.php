<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('messages', function (Blueprint $t) {
            $t->id();
            $t->foreignId('mission_id')->constrained()->cascadeOnDelete();
            $t->foreignId('sender_id')->constrained('users');
            $t->text('body');
            $t->boolean('was_masked')->default(false);
            $t->timestampTz('created_at')->useCurrent();
            $t->index(['mission_id', 'created_at']);
        });
        Schema::create('detection_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained();
            $t->foreignId('mission_id')->nullable()->constrained();
            $t->string('source');                          // chat|request|profile
            $t->unsignedInteger('score');
            $t->string('decision');                        // allow|warn|block
            $t->jsonb('reasons')->nullable();
            $t->timestampTz('created_at')->useCurrent();
            $t->index(['user_id', 'created_at']);
        });
        Schema::create('alerts', function (Blueprint $t) {
            $t->id();
            $t->foreignId('detection_log_id')->nullable()->constrained();
            $t->foreignId('user_id')->constrained();
            $t->string('type');
            $t->string('status')->default('open');         // open|handled
            $t->foreignId('handled_by')->nullable()->constrained('users');
            $t->timestampTz('handled_at')->nullable();
            $t->timestampTz('created_at')->useCurrent();
        });
        Schema::create('settings', function (Blueprint $t) {
            $t->string('key')->primary();
            $t->string('value');
        });
    }
    public function down(): void {
        foreach (['settings','alerts','detection_logs','messages'] as $x) Schema::dropIfExists($x);
    }
};
