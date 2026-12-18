<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('debts', function (Blueprint $table) {
            // Whether this debt should move Current Balance at all — off for money given/received
            // before using the app, or that never came from tracked funds. Defaults true so every
            // existing debt keeps affecting the balance exactly as it already did.
            $table->boolean('affects_balance')->default(true)->after('amount');
        });
    }

    public function down(): void
    {
        Schema::table('debts', function (Blueprint $table) {
            $table->dropColumn('affects_balance');
        });
    }
};
