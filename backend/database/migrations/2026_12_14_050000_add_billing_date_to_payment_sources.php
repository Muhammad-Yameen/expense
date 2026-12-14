<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payment_sources', function (Blueprint $table) {
            // Day of the month (1-31) a credit card's bill is due. Only meaningful for
            // type = credit_card; feeds the bill-reminder notification planned once
            // per-module notification permissions ship.
            $table->unsignedTinyInteger('billing_date')->nullable()->after('is_default');
        });
    }

    public function down(): void
    {
        Schema::table('payment_sources', function (Blueprint $table) {
            $table->dropColumn('billing_date');
        });
    }
};
