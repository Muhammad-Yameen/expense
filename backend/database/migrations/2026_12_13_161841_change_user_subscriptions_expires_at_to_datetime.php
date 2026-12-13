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
        // TIMESTAMP maxes out at 2038 (MySQL); lifetime subscriptions need a sentinel far
        // beyond that, so expires_at needs DATETIME's much larger range instead.
        Schema::table('user_subscriptions', function (Blueprint $table) {
            $table->dateTime('expires_at')->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('user_subscriptions', function (Blueprint $table) {
            $table->timestamp('expires_at')->change();
        });
    }
};
