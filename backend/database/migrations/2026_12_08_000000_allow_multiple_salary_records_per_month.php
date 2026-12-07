<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('salary_records')) {
            Schema::table('salary_records', function (Blueprint $table) {
                $table->dropForeign(['user_id']);
                $table->dropUnique(['user_id', 'month']);
                $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('salary_records')) {
            Schema::table('salary_records', function (Blueprint $table) {
                $table->dropForeign(['user_id']);
                $table->unique(['user_id', 'month']);
                $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
            });
        }
    }
};
