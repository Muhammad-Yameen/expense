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
        Schema::create('ad_free_access_claims', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->uuid('token')->unique();
            $table->unsignedTinyInteger('slot'); // 1 or 2 of the 2 ads required
            $table->timestamp('completed_at')->nullable();
            $table->boolean('redeemed')->default(false);
            $table->timestamps();
            $table->index(['user_id', 'completed_at', 'redeemed']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ad_free_access_claims');
    }
};
