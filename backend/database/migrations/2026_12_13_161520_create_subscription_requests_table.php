<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('subscription_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subscription_plan_id')->nullable()->constrained()->nullOnDelete();
            // Snapshot of the plan at request time, so this stays meaningful even if the plan changes later.
            $table->string('plan_key', 10);
            $table->string('plan_name');
            $table->decimal('price', 10, 2);
            $table->string('currency', 10);
            $table->string('phone');
            $table->string('whatsapp');
            $table->text('message')->nullable();
            $table->string('status', 12)->default('pending'); // pending | approved | rejected | activated
            $table->text('admin_notes')->nullable();
            $table->string('payment_method')->nullable();
            $table->string('payment_reference')->nullable();
            $table->foreignId('user_subscription_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('activated_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('subscription_requests');
    }
};
