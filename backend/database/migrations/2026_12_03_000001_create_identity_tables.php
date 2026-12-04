<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::dropIfExists('users');
        Schema::create('users', function (Blueprint $t) {
            $t->id();
            $t->string('pseudo')->unique();
            $t->string('email')->unique();
            $t->string('phone')->unique();
            $t->string('password');
            $t->string('role')->default('client');      // client|provider|manager|admin
            $t->string('status')->default('active');    // active|pending|restricted
            $t->string('locale', 5)->default('fr');
            $t->string('timezone')->default('UTC');
            $t->string('country_code', 2)->nullable();
            $t->timestampTz('phone_verified_at')->nullable();
            $t->rememberToken();
            $t->timestampsTz();
        });
        Schema::create('provider_profiles', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $t->string('kind');                          // courier|service|guardian
            $t->string('document_path')->nullable();
            $t->string('validation_status')->default('pending'); // pending|approved|rejected
            $t->foreignId('validated_by')->nullable()->constrained('users');
            $t->timestampTz('validated_at')->nullable();
            $t->timestampsTz();
        });
        Schema::create('otp_codes', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('code_hash');
            $t->string('purpose');
            $t->timestampTz('expires_at');
            $t->timestampTz('used_at')->nullable();
            $t->timestampsTz();
        });
    }
    public function down(): void {
        Schema::dropIfExists('otp_codes');
        Schema::dropIfExists('provider_profiles');
        Schema::dropIfExists('users');
    }
};
