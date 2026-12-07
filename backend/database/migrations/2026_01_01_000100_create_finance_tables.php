<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('icon', 16)->default('📂');
            $table->string('color', 16)->default('#6b7280');
            $table->timestamps();
        });

        Schema::create('payment_sources', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('type', 20)->default('other'); // cash | debit_card | credit_card | bank_transfer | other
            $table->string('icon', 16)->default('💳');
            $table->string('color', 16)->default('#6b7280');
            $table->boolean('is_default')->default(false);
            $table->timestamps();
        });

        Schema::create('expenses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('description');
            $table->decimal('amount', 12, 2);
            $table->string('currency', 10)->default('USD');
            $table->date('date');
            $table->string('category');
            $table->text('notes')->nullable();
            $table->foreignId('payment_source_id')->nullable()->constrained()->nullOnDelete();
            $table->boolean('credit_card_settled')->default(true);
            $table->timestamps();
            $table->index(['user_id', 'date']);
        });

        Schema::create('income_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->decimal('amount', 12, 2);
            $table->string('currency', 10)->default('USD');
            $table->string('source');
            $table->text('description')->nullable();
            $table->date('date');
            $table->timestamps();
            $table->index(['user_id', 'date']);
        });

        Schema::create('debts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('person_name');
            $table->string('type', 10); // owe | owed
            $table->decimal('amount', 12, 2);
            $table->decimal('returned_amount', 12, 2)->default(0);
            $table->string('currency', 10)->default('USD');
            $table->string('status', 10)->default('pending'); // pending | partial | settled
            $table->date('date');
            $table->text('reason')->nullable();
            $table->timestamp('settled_at')->nullable();
            $table->timestamps();
        });

        Schema::create('salary_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('month', 7); // YYYY-MM
            $table->decimal('expected_amount', 12, 2);
            $table->decimal('received_amount', 12, 2)->default(0);
            $table->string('currency', 10)->default('USD');
            $table->string('status', 10)->default('pending'); // pending | partial | full
            $table->text('notes')->nullable();
            $table->date('received_date')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'month']);
        });

        Schema::create('subscription_pricing', function (Blueprint $table) {
            $table->id();
            $table->string('country_code', 10);
            $table->string('country_name');
            $table->string('currency', 10);
            $table->decimal('monthly_price', 10, 2);
            $table->decimal('yearly_price', 10, 2);
            $table->unsignedInteger('referral_bonus_percent')->default(10);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('user_subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('billing_cycle', 10); // monthly | yearly
            $table->string('country_code', 10);
            $table->string('currency', 10);
            $table->decimal('price', 10, 2);
            $table->string('status', 12)->default('active'); // active | cancelled | expired
            $table->timestamp('started_at');
            $table->timestamp('expires_at');
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();
        });

        Schema::create('referral_earnings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('referrer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('referred_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('subscription_id')->constrained('user_subscriptions')->cascadeOnDelete();
            $table->unsignedInteger('bonus_percent');
            $table->decimal('subscription_price', 10, 2);
            $table->decimal('bonus_amount', 10, 2);
            $table->string('currency', 10);
            $table->string('status', 12)->default('pending'); // pending | paid | cancelled
            $table->timestamps();
        });

        Schema::create('seo_settings', function (Blueprint $table) {
            $table->id();
            $table->string('page_key', 100)->unique();
            $table->string('page_title');
            $table->text('meta_description')->nullable();
            $table->text('meta_keywords')->nullable();
            $table->string('og_title')->nullable();
            $table->text('og_description')->nullable();
            $table->string('og_image', 500)->nullable();
            $table->timestamps();
        });

        Schema::create('contact_submissions', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email');
            $table->string('subject', 500);
            $table->text('message');
            $table->string('status', 12)->default('new'); // new | read | replied
            $table->timestamps();
        });

        Schema::create('plan_limits', function (Blueprint $table) {
            $table->id();
            $table->string('module', 20); // expenses | debts | salary | categories
            $table->string('plan_type', 10); // free | monthly | yearly
            $table->unsignedInteger('max_records')->nullable(); // null = unlimited
            $table->boolean('is_premium')->default(false);
            $table->timestamps();
            $table->unique(['module', 'plan_type']);
        });

        Schema::create('ad_settings', function (Blueprint $table) {
            $table->id();
            $table->boolean('is_enabled')->default(false);
            $table->string('google_ads_client_id')->nullable();
            $table->string('google_ads_slot_id')->nullable();
            $table->unsignedInteger('ad_unlock_amount')->default(5);
            $table->timestamps();
        });

        Schema::create('ad_unlocks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('module', 20);
            $table->unsignedInteger('credits_remaining')->default(0);
            $table->unsignedInteger('total_earned')->default(0);
            $table->timestamps();
            $table->unique(['user_id', 'module']);
        });
    }

    public function down(): void
    {
        foreach (['ad_unlocks', 'ad_settings', 'plan_limits', 'contact_submissions', 'seo_settings', 'referral_earnings',
            'user_subscriptions', 'subscription_pricing', 'salary_records', 'debts', 'income_records', 'expenses',
            'payment_sources', 'categories'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
