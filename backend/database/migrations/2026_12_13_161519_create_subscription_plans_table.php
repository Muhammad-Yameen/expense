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
        Schema::create('subscription_plans', function (Blueprint $table) {
            $table->id();
            $table->string('key', 10)->unique(); // monthly | yearly | lifetime
            $table->string('name');
            $table->decimal('price', 10, 2);
            $table->string('currency', 10)->default('USD');
            $table->unsignedInteger('duration_days')->nullable(); // null = lifetime
            $table->boolean('is_active')->default(true);
            $table->json('features')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('subscription_plans');
    }
};
