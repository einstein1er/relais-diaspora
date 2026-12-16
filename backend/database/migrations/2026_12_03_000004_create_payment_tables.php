<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('payments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('mission_id')->unique()->constrained();
            $t->unsignedBigInteger('amount_xof');
            $t->string('state')->default('initiated');
            $t->string('idempotency_key')->unique();
            $t->string('psp_reference')->nullable();
            $t->timestampTz('payout_sent_at')->nullable();
            $t->timestampTz('closed_at')->nullable();
            $t->timestampsTz();
        });
        Schema::create('ledger_entries', function (Blueprint $t) {
            $t->id();
            $t->foreignId('payment_id')->constrained();
            $t->string('type');
            $t->bigInteger('amount_xof');
            $t->string('reference')->nullable();
            $t->timestampTz('created_at')->useCurrent();
        });
        Schema::create('webhook_events', function (Blueprint $t) {
            $t->id();
            $t->string('event_id')->unique();
            $t->jsonb('payload')->nullable();
            $t->timestampTz('received_at')->useCurrent();
        });
        Schema::create('disputes', function (Blueprint $t) {
            $t->id();
            $t->foreignId('payment_id')->constrained();
            $t->foreignId('opened_by')->constrained('users');
            $t->text('reason');
            $t->string('opened_from_state');
            $t->string('status')->default('open');       // open|resolved
            $t->string('decision')->nullable();           // pay|refund
            $t->foreignId('decided_by')->nullable()->constrained('users');
            $t->text('decision_note')->nullable();
            $t->timestampTz('decided_at')->nullable();
            $t->timestampTz('created_at')->useCurrent();
        });
        if (DB::getDriverName() === 'pgsql') {   // journal en ajout seul
            DB::unprepared("CREATE RULE ledger_no_update AS ON UPDATE TO ledger_entries DO INSTEAD NOTHING;
                            CREATE RULE ledger_no_delete AS ON DELETE TO ledger_entries DO INSTEAD NOTHING;");
        }
    }
    public function down(): void {
        foreach (['disputes','webhook_events','ledger_entries','payments'] as $x) Schema::dropIfExists($x);
    }
};
