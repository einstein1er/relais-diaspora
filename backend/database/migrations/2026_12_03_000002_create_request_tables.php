<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('requests', function (Blueprint $t) {
            $t->id();
            $t->foreignId('client_id')->constrained('users');
            $t->string('type');                           // course|service|house|construction
            $t->string('title');
            $t->text('description')->nullable();
            $t->string('location_text')->nullable();
            $t->text('address_private')->nullable();      // visible apres choix de l'intervenant
            $t->unsignedBigInteger('budget_cap_xof')->nullable();
            $t->timestampTz('deadline_at')->nullable();
            $t->date('period_start')->nullable();
            $t->date('period_end')->nullable();
            $t->jsonb('details')->nullable();             // champs propres au type
            $t->string('state')->default('published');    // published|assigned|cancelled
            $t->timestampsTz();
            $t->index(['state', 'type']);
        });
        Schema::create('request_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('request_id')->constrained()->cascadeOnDelete();
            $t->string('label');
            $t->unsignedInteger('quantity')->default(1);
        });
        Schema::create('offers', function (Blueprint $t) {
            $t->id();
            $t->foreignId('request_id')->constrained()->cascadeOnDelete();
            $t->foreignId('provider_id')->constrained('users');
            $t->unsignedBigInteger('price_xof');
            $t->unsignedInteger('delay_hours');
            $t->text('message')->nullable();
            $t->string('status')->default('pending');    // pending|accepted|rejected
            $t->timestampsTz();
            $t->unique(['request_id', 'provider_id']);
        });
        Schema::create('missions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('request_id')->unique()->constrained();
            $t->foreignId('offer_id')->unique()->constrained();
            $t->foreignId('client_id')->constrained('users');
            $t->foreignId('provider_id')->constrained('users');
            $t->string('state')->default('assigned');
            $t->string('delivery_code_hash');
            $t->text('delivery_code_enc');               // pour l'afficher au client
            $t->timestampTz('delivery_code_used_at')->nullable();
            $t->timestampTz('closed_at')->nullable();
            $t->timestampsTz();
        });
        Schema::create('mission_steps', function (Blueprint $t) {
            $t->id();
            $t->foreignId('mission_id')->constrained()->cascadeOnDelete();
            $t->string('state');
            $t->foreignId('declared_by')->constrained('users');
            $t->text('note')->nullable();
            $t->timestampTz('created_at')->useCurrent();
        });
        Schema::create('proofs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('step_id')->constrained('mission_steps')->cascadeOnDelete();
            $t->string('path');
            $t->string('mime');
            $t->unsignedInteger('size_bytes');
            $t->timestampTz('taken_at')->useCurrent();
        });
        Schema::create('reviews', function (Blueprint $t) {  // priorite S
            $t->id();
            $t->foreignId('mission_id')->unique()->constrained();
            $t->unsignedTinyInteger('rating');
            $t->text('comment')->nullable();
            $t->timestampTz('created_at')->useCurrent();
        });
    }
    public function down(): void {
        foreach (['reviews','proofs','mission_steps','missions','offers','request_items','requests'] as $x) Schema::dropIfExists($x);
    }
};
