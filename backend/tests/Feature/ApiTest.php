<?php

namespace Tests\Feature;

use App\Models\AdSetting;
use App\Models\PaymentSource;
use App\Models\SubscriptionPlan;
use App\Models\SubscriptionPricing;
use App\Models\User;
use App\Services\DefaultUserData;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Str;
use Tests\TestCase;

class ApiTest extends TestCase
{
    use RefreshDatabase;

    private function user(string $role = 'user', array $extra = []): User
    {
        $u = User::create($extra + [
            'name' => 'Test '.$role, 'email' => uniqid().'@ex.com', 'password' => 'password123',
            'role' => $role, 'referral_code' => DefaultUserData::referralCode(),
        ]);
        DefaultUserData::seed($u);
        return $u;
    }

    public function test_register_login_me_logout(): void
    {
        $r = $this->postJson('/api/auth/register', [
            'name' => 'Yam', 'email' => 'yam@ex.com', 'password' => 'secret123', 'password_confirmation' => 'secret123',
        ])->assertCreated()->assertJsonPath('user.role', 'user');
        $this->assertNotEmpty($r->json('token'));
        $this->assertSame(8, User::where('email', 'yam@ex.com')->first()->categories()->count());

        $this->postJson('/api/auth/login', ['email' => 'yam@ex.com', 'password' => 'wrong'])->assertStatus(422);
        $token = $this->postJson('/api/auth/login', ['email' => 'YAM@ex.com', 'password' => 'secret123'])->assertOk()->json('token');

        $this->withToken($token)->getJson('/api/auth/me')->assertOk()->assertJsonPath('user.email', 'yam@ex.com');
        $this->withToken($token)->postJson('/api/auth/logout')->assertOk();
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_register_rejects_bad_referral_and_cannot_self_promote(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'X', 'email' => 'x@ex.com', 'password' => 'secret123', 'password_confirmation' => 'secret123', 'referral_code' => 'NOPE',
        ])->assertStatus(422);
        $this->postJson('/api/auth/register', [
            'name' => 'X', 'email' => 'x@ex.com', 'password' => 'secret123', 'password_confirmation' => 'secret123', 'role' => 'admin',
        ])->assertCreated()->assertJsonPath('user.role', 'user');
    }

    public function test_password_reset_flow_sends_email(): void
    {
        Notification::fake();
        $u = $this->user();
        $this->postJson('/api/auth/forgot-password', ['email' => $u->email])->assertOk();
        $token = null;
        Notification::assertSentTo($u, ResetPassword::class, function ($n) use (&$token) { $token = $n->token; return true; });
        $this->postJson('/api/auth/reset-password', [
            'token' => $token, 'email' => $u->email, 'password' => 'newpass123', 'password_confirmation' => 'newpass123',
        ])->assertOk();
        $this->postJson('/api/auth/login', ['email' => $u->email, 'password' => 'newpass123'])->assertOk();
    }

    public function test_guests_are_rejected(): void
    {
        $this->getJson('/api/admin/stats')->assertUnauthorized();
        $this->getJson('/api/expenses')->assertUnauthorized();
    }

    public function test_admin_routes_need_admin_role(): void
    {
        $user = $this->user();
        foreach (['/api/admin/stats', '/api/admin/users', '/api/admin/plan-limits', '/api/admin/ad-settings'] as $url) {
            $this->actingAs($user)->getJson($url)->assertForbidden();
        }
        $this->actingAs($user)->putJson('/api/admin/ad-settings', ['is_enabled' => true])->assertForbidden();

        $admin = $this->user('admin');
        $this->actingAs($admin)->getJson('/api/admin/stats')->assertOk()->assertJsonPath('total_users', 2);
        $this->actingAs($admin)->patchJson("/api/admin/users/{$user->id}", ['role' => 'admin'])->assertOk();
        $this->actingAs($admin)->patchJson("/api/admin/users/{$admin->id}", ['role' => 'user'])->assertForbidden();
    }

    public function test_users_cannot_touch_each_others_records(): void
    {
        $a = $this->user();
        $b = $this->user();
        $id = $this->actingAs($a)->postJson('/api/expenses', [
            'description' => 'Lunch', 'amount' => 10, 'currency' => 'USD', 'date' => now()->format('Y-m-d'), 'category' => 'Food',
        ])->assertCreated()->json('id');

        $this->actingAs($b)->getJson("/api/expenses/$id")->assertNotFound();
        $this->actingAs($b)->patchJson("/api/expenses/$id", ['amount' => 1])->assertNotFound();
        $this->actingAs($b)->deleteJson("/api/expenses/$id")->assertNotFound();
        $this->actingAs($b)->getJson('/api/expenses')->assertJsonCount(0);

        // b cannot attach a's payment source to an expense
        $psA = $a->paymentSources()->first()->id;
        $this->actingAs($b)->postJson('/api/expenses', [
            'description' => 'x', 'amount' => 1, 'currency' => 'USD', 'date' => now()->format('Y-m-d'), 'category' => 'Food', 'payment_source_id' => $psA,
        ])->assertNotFound();
    }

    public function test_credit_card_expenses_and_settle(): void
    {
        $u = $this->user();
        $card = $u->paymentSources()->where('type', 'credit_card')->first();
        $this->actingAs($u)->postJson('/api/expenses', [
            'description' => 'TV', 'amount' => 300, 'currency' => 'USD', 'date' => now()->format('Y-m-d'), 'category' => 'Shopping', 'payment_source_id' => $card->id,
        ])->assertCreated()->assertJsonPath('credit_card_settled', false);
        $this->actingAs($u)->getJson('/api/dashboard/summary')->assertOk()
            ->assertJsonPath('credit_card_outstanding_by_currency.0.total', 300);
        $this->actingAs($u)->postJson("/api/payment-sources/{$card->id}/settle")->assertOk()->assertJsonPath('settled_count', 1);
        $this->actingAs($u)->getJson('/api/dashboard/summary')->assertJsonCount(0, 'credit_card_outstanding_by_currency');
    }

    public function test_dashboard_month_all_and_date_range_filters(): void
    {
        $u = $this->user();
        foreach (['2026-01-10' => 100, '2026-02-15' => 50, '2026-03-20' => 25] as $date => $amount) {
            $this->actingAs($u)->postJson('/api/expenses', [
                'description' => 'X', 'amount' => $amount, 'currency' => 'USD', 'date' => $date, 'category' => 'Food',
            ])->assertCreated();
        }
        $total = fn (array $q) => $this->actingAs($u)->getJson('/api/dashboard/summary?'.http_build_query($q))->assertOk()->json('expenses_by_currency.0.total');

        $this->assertEquals(50, $total(['month' => '2026-02']));
        $this->assertEquals(175, $total(['all' => 1]));
        $this->assertEquals(150, $total(['from' => '2026-01-01', 'to' => '2026-02-28']));
        $this->actingAs($u)->getJson('/api/dashboard/expense-by-category?all=1')->assertJsonPath('0.total', 175);
        $this->actingAs($u)->getJson('/api/dashboard/summary?from=2026-03-01&to=2026-01-01')->assertStatus(422);
        $this->actingAs($u)->getJson('/api/dashboard/summary?month=2026-02')->assertJsonCount(1, 'recent_expenses');
        $this->actingAs($u)->getJson('/api/dashboard/summary?all=1')->assertJsonCount(3, 'recent_expenses');

        foreach (['2026-01' => 400, '2026-02' => 300, '2026-03' => 200] as $m => $received) {
            $this->actingAs($u)->postJson('/api/salary', ['month' => $m, 'expected_amount' => 500, 'received_amount' => $received, 'currency' => 'USD'])->assertSuccessful();
        }
        $this->actingAs($u)->getJson('/api/dashboard/summary?all=1')
            ->assertJsonPath('salary_totals.0.expected_amount', 1500)->assertJsonPath('salary_totals.0.received_amount', 900)->assertJsonPath('salary_totals.0.months', 3);
        $this->actingAs($u)->getJson('/api/dashboard/summary?from=2026-01-15&to=2026-02-10')
            ->assertJsonPath('salary_totals.0.received_amount', 700)->assertJsonPath('salary_totals.0.months', 2);
        $this->actingAs($u)->getJson('/api/dashboard/summary?month=2026-03')->assertJsonPath('salary.received_amount', 200);
    }

    public function test_cash_in_hand_is_income_minus_expenses_minus_lent_plus_borrowed(): void
    {
        $u = $this->user();
        $this->actingAs($u)->postJson('/api/income', ['amount' => 10000, 'currency' => 'USD', 'source' => 'Job', 'date' => '2026-01-05'])->assertCreated();
        $this->actingAs($u)->postJson('/api/debts', ['person_name' => 'Ali', 'type' => 'owed', 'amount' => 2000, 'currency' => 'USD', 'date' => '2026-01-10'])->assertCreated();
        $sara = $this->actingAs($u)->postJson('/api/debts', ['person_name' => 'Sara', 'type' => 'owe', 'amount' => 1000, 'currency' => 'USD', 'date' => '2026-01-12'])->assertCreated()->json('id');

        $this->actingAs($u)->getJson('/api/dashboard/summary')
            ->assertJsonPath('cash_in_hand_by_currency.0.total', 9000);

        $this->actingAs($u)->postJson("/api/debts/$sara/settle")->assertOk();
        $this->actingAs($u)->getJson('/api/dashboard/summary')->assertJsonPath('cash_in_hand_by_currency.0.total', 8000);
    }

    public function test_debt_partial_returns_and_settle(): void
    {
        $u = $this->user();
        $id = $this->actingAs($u)->postJson('/api/debts', [
            'person_name' => 'Ali', 'type' => 'owed', 'amount' => 100, 'currency' => 'PKR', 'date' => now()->format('Y-m-d'),
        ])->assertCreated()->json('id');
        $this->actingAs($u)->postJson("/api/debts/$id/return", ['amount' => 40])->assertJsonPath('status', 'partial')->assertJsonPath('returned_amount', 40);
        $this->actingAs($u)->getJson('/api/dashboard/summary')->assertJsonPath('owed_to_me_by_currency.0.total', 60);
        $this->actingAs($u)->postJson("/api/debts/$id/return", ['amount' => 100])->assertJsonPath('status', 'settled')->assertJsonPath('returned_amount', 100);
    }

    public function test_salary_adds_a_new_record_and_payment_updates_balance(): void
    {
        $u = $this->user();
        $this->actingAs($u)->postJson('/api/salary', ['month' => '2026-11', 'expected_amount' => 1000, 'received_amount' => 400, 'currency' => 'USD'])
            ->assertCreated()->assertJsonPath('status', 'partial');
        $this->actingAs($u)->postJson('/api/salary', ['month' => '2026-12', 'expected_amount' => 1000, 'received_amount' => 600, 'currency' => 'USD'])
            ->assertCreated()->assertJsonPath('status', 'partial');
        $this->assertSame(2, $u->salaryRecords()->count());

        $salaryId = $u->salaryRecords()->oldest('id')->value('id');
        $this->actingAs($u)->postJson("/api/salary/$salaryId/payment", [
            'amount' => 600,
            'received_date' => '2026-11-25',
        ])->assertOk()->assertJsonPath('status', 'full')->assertJsonPath('received_amount', 1000);
    }

    public function test_salary_records_do_not_change_cash_and_income_crud_does(): void
    {
        $u = $this->user();
        $salaryId = $this->actingAs($u)->postJson('/api/salary', [
            'month' => '2026-11', 'expected_amount' => 1000, 'received_amount' => 500, 'currency' => 'USD',
        ])->assertCreated()->json('id');
        $this->actingAs($u)->patchJson("/api/salary/$salaryId", ['received_amount' => 700])
            ->assertOk()->assertJsonPath('received_amount', 700);
        $this->actingAs($u)->postJson("/api/salary/$salaryId/payment", ['amount' => 300])
            ->assertOk()->assertJsonPath('received_amount', 1000);
        $this->actingAs($u)->getJson('/api/dashboard/summary')->assertOk()->assertJsonPath('cash_in_hand_by_currency', []);

        $incomeId = $this->actingAs($u)->postJson('/api/income', [
            'amount' => 700, 'currency' => 'USD', 'source' => 'Salary', 'date' => '2026-11-30',
        ])->assertCreated()->json('id');
        $this->actingAs($u)->getJson('/api/dashboard/summary')->assertJsonPath('cash_in_hand_by_currency.0.total', 700);

        $this->actingAs($u)->patchJson("/api/income/$incomeId", ['amount' => 950])
            ->assertOk()->assertJsonPath('amount', 950);
        $this->actingAs($u)->getJson('/api/dashboard/summary')->assertJsonPath('cash_in_hand_by_currency.0.total', 950);

        $this->actingAs($u)->deleteJson("/api/income/$incomeId")->assertNoContent();
        $this->actingAs($u)->getJson('/api/dashboard/summary')->assertJsonPath('cash_in_hand_by_currency', []);
    }

    public function test_expense_crud_and_credit_card_settlement_update_cash_once(): void
    {
        $u = $this->user();
        $sources = $u->paymentSources()->get()->keyBy('type');
        $this->actingAs($u)->postJson('/api/income', [
            'amount' => 1000, 'currency' => 'USD', 'source' => 'Work', 'date' => '2026-12-01',
        ])->assertCreated();

        $expenseIds = [];
        foreach (['cash' => 10, 'debit_card' => 20, 'credit_card' => 30] as $type => $amount) {
            $expenseIds[$type] = $this->actingAs($u)->postJson('/api/expenses', [
                'description' => 'Purchase', 'amount' => $amount, 'currency' => 'USD', 'date' => '2026-12-01',
                'category' => 'Other', 'payment_source_id' => $sources[$type]->id,
            ])->assertCreated()->json('id');
        }
        $this->actingAs($u)->getJson('/api/dashboard/summary')->assertJsonPath('cash_in_hand_by_currency.0.total', 940)
            ->assertJsonPath('credit_card_outstanding_by_currency.0.total', 30);

        foreach (['cash' => 15, 'debit_card' => 25, 'credit_card' => 35] as $type => $amount) {
            $this->actingAs($u)->patchJson("/api/expenses/{$expenseIds[$type]}", ['amount' => $amount])
                ->assertOk()->assertJsonPath('amount', $amount);
        }
        $this->actingAs($u)->getJson('/api/dashboard/summary')->assertJsonPath('cash_in_hand_by_currency.0.total', 925)
            ->assertJsonPath('credit_card_outstanding_by_currency.0.total', 35);

        $this->actingAs($u)->deleteJson('/api/expenses/'.$expenseIds['cash'])->assertNoContent();
        $this->actingAs($u)->deleteJson('/api/expenses/'.$expenseIds['debit_card'])->assertNoContent();
        $this->actingAs($u)->getJson('/api/dashboard/summary')->assertJsonPath('cash_in_hand_by_currency.0.total', 965);

        $this->actingAs($u)->postJson("/api/payment-sources/{$sources['credit_card']->id}/settle")
            ->assertOk()->assertJsonPath('settled_count', 1);
        $this->actingAs($u)->getJson('/api/dashboard/summary')->assertJsonPath('cash_in_hand_by_currency.0.total', 965)
            ->assertJsonCount(0, 'credit_card_outstanding_by_currency');

        $this->actingAs($u)->deleteJson('/api/expenses/'.$expenseIds['credit_card'])->assertNoContent();
        $this->actingAs($u)->getJson('/api/dashboard/summary')->assertJsonPath('cash_in_hand_by_currency.0.total', 1000);
    }

    public function test_salary_month_is_unique_per_user_on_create_and_update(): void
    {
        $u = $this->user();
        $otherUser = $this->user();
        $salary = ['month' => '2026-11', 'expected_amount' => 1000, 'currency' => 'USD'];

        $salaryId = $this->actingAs($u)->postJson('/api/salary', $salary)->assertCreated()->json('id');
        $this->actingAs($u)->postJson('/api/salary', $salary)
            ->assertStatus(422)->assertJsonPath('errors.month.0', 'The month has already been taken.');
        $this->actingAs($otherUser)->postJson('/api/salary', $salary)->assertCreated();

        $nextMonthSalaryId = $this->actingAs($u)->postJson('/api/salary', array_merge($salary, ['month' => '2026-12']))
            ->assertCreated()->json('id');
        $this->actingAs($u)->patchJson("/api/salary/$nextMonthSalaryId", ['month' => '2026-11'])
            ->assertStatus(422)->assertJsonPath('errors.month.0', 'The month has already been taken.');
        $this->actingAs($u)->patchJson("/api/salary/$salaryId", ['month' => '2026-11'])->assertOk();

        $this->assertSame(2, $u->salaryRecords()->count());
    }

    public function test_free_plan_limit_ad_unlock_and_subscription(): void
    {
        $this->seed();
        $u = $this->user('user', ['country' => 'PK']);
        for ($i = 0; $i < 5; $i++) {
            $this->actingAs($u)->postJson('/api/debts', ['person_name' => "P$i", 'type' => 'owe', 'amount' => 1, 'currency' => 'USD', 'date' => '2026-12-01'])->assertCreated();
        }
        $this->actingAs($u)->postJson('/api/debts', ['person_name' => 'P6', 'type' => 'owe', 'amount' => 1, 'currency' => 'USD', 'date' => '2026-12-01'])
            ->assertForbidden()->assertJsonPath('error', 'limit_exceeded');

        AdSetting::query()->update(['is_enabled' => true, 'ad_unlock_amount' => 2]);
        $this->actingAs($u)->postJson('/api/ads/unlock/debts')->assertOk()->assertJsonPath('credits_granted', 2);
        $this->actingAs($u)->postJson('/api/debts', ['person_name' => 'P6', 'type' => 'owe', 'amount' => 1, 'currency' => 'USD', 'date' => '2026-12-01'])->assertCreated();

        // Direct purchase is disabled — there's no payment gateway yet.
        $this->actingAs($u)->postJson('/api/subscriptions/subscribe', ['billing_cycle' => 'monthly'])->assertForbidden();

        // Referral bonus goes to the referrer once an admin activates the referred user's request.
        $referrer = $this->user();
        $u->update(['used_referral_code' => $referrer->referral_code]);
        $admin = $this->user('admin');
        $plan = SubscriptionPlan::create(['key' => 'monthly', 'name' => 'Monthly', 'price' => 499, 'currency' => 'PKR', 'duration_days' => 30, 'is_active' => true]);
        $req = $this->actingAs($u)->postJson('/api/subscription-requests', [
            'subscription_plan_id' => $plan->id, 'phone' => '123', 'whatsapp' => '123',
        ])->assertCreated()->json();
        $this->actingAs($admin)->postJson("/api/admin/subscription-requests/{$req['id']}/activate", [])->assertOk();
        $this->actingAs($u)->getJson('/api/subscriptions/current')->assertJsonPath('plan', 'monthly');
        $this->actingAs($referrer)->getJson('/api/profile/referrals')->assertJsonPath('total_referrals', 1)->assertJsonPath('earnings.0.bonus_amount', 49.9);
        $this->actingAs($u)->getJson('/api/plan-limits')->assertJsonPath('debts.limit', null);
    }

    public function test_sync_expenses_translates_payment_source_uuid(): void
    {
        // The client only knows payment sources by uuid; the expenses FK is the server's
        // integer id — the push/pull must translate between the two or expenses referencing
        // a locally-created payment source get rejected (the uuid doesn't fit the FK column).
        $u = $this->user();
        $sourceUuid = (string) Str::uuid();
        $expenseUuid = (string) Str::uuid();
        $now = now()->toISOString();

        $this->actingAs($u)->postJson('/api/sync/payment_sources/push', ['rows' => [[
            'uuid' => $sourceUuid, 'updated_at' => $now, 'deleted' => false,
            'name' => 'Cash Wallet', 'type' => 'cash', 'icon' => 'wallet', 'color' => '#000', 'is_default' => false,
        ]]])->assertOk()->assertJsonPath('results.0.status', 'accepted');

        $push = $this->actingAs($u)->postJson('/api/sync/expenses/push', ['rows' => [[
            'uuid' => $expenseUuid, 'updated_at' => $now, 'deleted' => false,
            'description' => 'Coffee', 'amount' => 5, 'currency' => 'USD', 'date' => '2026-12-14',
            'category' => 'Food', 'notes' => null, 'payment_source_id' => $sourceUuid, 'credit_card_settled' => false,
        ]]])->assertOk();

        $push->assertJsonPath('results.0.status', 'accepted');
        $push->assertJsonPath('results.0.row.payment_source_id', $sourceUuid);
        $this->assertDatabaseHas('expenses', [
            'uuid' => $expenseUuid,
            'payment_source_id' => PaymentSource::where('uuid', $sourceUuid)->value('id'),
        ]);

        $pull = $this->actingAs($u)->getJson('/api/sync/expenses')->assertOk()->json();
        $this->assertSame($sourceUuid, collect($pull['data'])->firstWhere('uuid', $expenseUuid)['payment_source_id']);
    }

    public function test_sync_push_rejects_uuid_already_owned_by_a_different_account(): void
    {
        // A client-generated uuid can, rarely, collide with one another account already used
        // (e.g. data that leaked across accounts on-device before that was fixed client-side).
        // The uuid column is globally unique, so this account can never create a row with that
        // exact id — the push must say so distinctly instead of a raw 500, so the client can
        // recover by giving the row a new uuid instead of retrying the same one forever.
        $owner = $this->user();
        $other = $this->user();
        $sharedUuid = (string) Str::uuid();
        $now = now()->toISOString();

        $this->actingAs($owner)->postJson('/api/sync/expenses/push', ['rows' => [[
            'uuid' => $sharedUuid, 'updated_at' => $now, 'deleted' => false,
            'description' => 'Owner expense', 'amount' => 10, 'currency' => 'USD', 'date' => '2026-12-14',
            'category' => 'Food', 'notes' => null, 'payment_source_id' => null, 'credit_card_settled' => false,
        ]]])->assertOk()->assertJsonPath('results.0.status', 'accepted');

        $push = $this->actingAs($other)->postJson('/api/sync/expenses/push', ['rows' => [[
            'uuid' => $sharedUuid, 'updated_at' => $now, 'deleted' => false,
            'description' => 'Other expense', 'amount' => 20, 'currency' => 'USD', 'date' => '2026-12-14',
            'category' => 'Travel', 'notes' => null, 'payment_source_id' => null, 'credit_card_settled' => false,
        ]]])->assertOk();

        $push->assertJsonPath('results.0.status', 'rejected');
        $push->assertJsonPath('results.0.reason', 'duplicate_uuid');
        // The owner's row must be untouched by the other account's rejected attempt.
        $this->assertDatabaseHas('expenses', ['uuid' => $sharedUuid, 'user_id' => $owner->id, 'description' => 'Owner expense']);
        $this->assertDatabaseMissing('expenses', ['user_id' => $other->id, 'description' => 'Other expense']);
    }

    public function test_sync_push_does_not_misread_an_unrelated_db_error_as_a_duplicate_uuid(): void
    {
        // QueryException::getMessage() always appends the full SQL, so an insert that fails for
        // any reason mentions "uuid" in the message just because it's one of the columns being
        // inserted — a message-text check alone would wrongly treat every failure as a uuid
        // collision and keep reassigning uuids forever instead of surfacing the real problem.
        // This sends a row missing the required `description` column (a NOT NULL violation that
        // has nothing to do with uuid) and checks it comes back as a genuine, diagnosable rejection.
        $u = $this->user();
        $push = $this->actingAs($u)->postJson('/api/sync/expenses/push', ['rows' => [[
            'uuid' => (string) Str::uuid(), 'updated_at' => now()->toISOString(), 'deleted' => false,
            'amount' => 10, 'currency' => 'USD', 'date' => '2026-12-14',
            'category' => 'Food', 'notes' => null, 'payment_source_id' => null, 'credit_card_settled' => false,
        ]]])->assertOk();

        $push->assertJsonPath('results.0.status', 'rejected');
        $push->assertJsonMissingPath('results.0.reason');
        $this->assertStringNotContainsString(
            'different account',
            $push->json('results.0.message'),
        );
    }

    public function test_sync_pull_never_sends_a_date_field_as_a_full_datetime(): void
    {
        // Expense::date (and debts.date, income_records.date, salary_records.received_date) is
        // cast as `date:Y-m-d`, but accessing it returns a Carbon instance — JSON-encoding that
        // directly ignores the cast's display format and emits a full ISO datetime instead, which
        // the client then caches locally and can never push back (a DATE column rejects it
        // outright). serialize() must always return a plain 'Y-m-d' string for these fields.
        $u = $this->user();
        $this->actingAs($u)->postJson('/api/sync/expenses/push', ['rows' => [[
            'uuid' => (string) Str::uuid(), 'updated_at' => now()->toISOString(), 'deleted' => false,
            'description' => 'Coffee', 'amount' => 5, 'currency' => 'USD', 'date' => '2026-12-14',
            'category' => 'Food', 'notes' => null, 'payment_source_id' => null, 'credit_card_settled' => false,
        ]]])->assertOk()->assertJsonPath('results.0.row.date', '2026-12-14');

        $pull = $this->actingAs($u)->getJson('/api/sync/expenses')->assertOk()->json();
        $this->assertSame('2026-12-14', collect($pull['data'])->first()['date']);
    }

    public function test_sync_push_recovers_a_date_field_already_corrupted_as_a_full_datetime(): void
    {
        // A client that received the malformed value from before the previous test's fix would
        // have it cached locally and keep resending it — this must be normalized back to a plain
        // date and saved, not rejected with "Incorrect date value" forever.
        $u = $this->user();
        $push = $this->actingAs($u)->postJson('/api/sync/expenses/push', ['rows' => [[
            'uuid' => (string) Str::uuid(), 'updated_at' => now()->toISOString(), 'deleted' => false,
            'description' => 'Corrupted date', 'amount' => 5, 'currency' => 'USD', 'date' => '2026-12-16T00:00:00.000000Z',
            'category' => 'Food', 'notes' => null, 'payment_source_id' => null, 'credit_card_settled' => false,
        ]]])->assertOk();

        $push->assertJsonPath('results.0.status', 'accepted');
        $push->assertJsonPath('results.0.row.date', '2026-12-16');
    }

    public function test_public_endpoints(): void
    {
        $this->seed();
        $this->getJson('/api/public/pricing')->assertOk()->assertJsonFragment(['country_code' => 'PK']);
        $this->getJson('/api/public/seo/home')->assertOk();
        $this->postJson('/api/public/contact', ['name' => 'A', 'email' => 'a@ex.com', 'subject' => 'Hi', 'message' => 'Hello'])->assertCreated();
        $this->postJson('/api/public/contact', ['name' => 'A'])->assertStatus(422);
    }

    // ── Wealth / Net Worth / Total Assets / Total Liabilities ──────────────────────────────────
    // Borrowed money is never income: it moves Cash in Hand and Total Liabilities by the same
    // amount, so Net Worth (Total Assets - Total Liabilities) only moves once that money is
    // actually spent, earned or repaid — never from the act of borrowing or lending itself.

    public function test_wealth_scenario_1_borrowing_moves_cash_and_debt_but_not_net_worth(): void
    {
        $u = $this->user();
        $this->actingAs($u)->postJson('/api/debts', [
            'person_name' => 'Lender', 'type' => 'owe', 'amount' => 2000, 'currency' => 'AED', 'date' => '2026-12-01',
        ])->assertCreated();

        $this->actingAs($u)->getJson('/api/dashboard/summary?all=1')
            ->assertJsonPath('cash_in_hand_by_currency.0.total', 2000)
            ->assertJsonPath('total_assets_by_currency.0.total', 2000)
            ->assertJsonPath('total_liabilities_by_currency.0.total', 2000)
            ->assertJsonPath('net_worth_by_currency.0.total', 0);
    }

    public function test_wealth_scenario_2_spending_borrowed_money_moves_cash_and_net_worth_but_not_debt(): void
    {
        $u = $this->user();
        $this->actingAs($u)->postJson('/api/debts', [
            'person_name' => 'Lender', 'type' => 'owe', 'amount' => 2000, 'currency' => 'AED', 'date' => '2026-12-01',
        ])->assertCreated();
        $this->actingAs($u)->postJson('/api/expenses', [
            'description' => 'Shopping', 'amount' => 500, 'currency' => 'AED', 'date' => '2026-12-02', 'category' => 'Other',
        ])->assertCreated();

        $this->actingAs($u)->getJson('/api/dashboard/summary?all=1')
            ->assertJsonPath('cash_in_hand_by_currency.0.total', 1500)
            ->assertJsonPath('total_liabilities_by_currency.0.total', 2000)
            ->assertJsonPath('net_worth_by_currency.0.total', -500);
    }

    public function test_wealth_scenario_3_salary_income_moves_cash_and_net_worth(): void
    {
        $u = $this->user();
        $this->actingAs($u)->postJson('/api/income', [
            'amount' => 10000, 'currency' => 'AED', 'source' => 'Salary', 'date' => '2026-12-01',
        ])->assertCreated();

        $this->actingAs($u)->getJson('/api/dashboard/summary?all=1')
            ->assertJsonPath('cash_in_hand_by_currency.0.total', 10000)
            ->assertJsonPath('net_worth_by_currency.0.total', 10000);
    }

    public function test_wealth_scenario_4_spending_salary_moves_cash_and_net_worth(): void
    {
        $u = $this->user();
        $this->actingAs($u)->postJson('/api/income', [
            'amount' => 10000, 'currency' => 'AED', 'source' => 'Salary', 'date' => '2026-12-01',
        ])->assertCreated();
        $this->actingAs($u)->postJson('/api/expenses', [
            'description' => 'Rent', 'amount' => 1000, 'currency' => 'AED', 'date' => '2026-12-02', 'category' => 'Other',
        ])->assertCreated();

        $this->actingAs($u)->getJson('/api/dashboard/summary?all=1')
            ->assertJsonPath('cash_in_hand_by_currency.0.total', 9000)
            ->assertJsonPath('net_worth_by_currency.0.total', 9000);
    }

    public function test_wealth_scenario_5_repaying_borrowed_money_moves_cash_and_debt_equally_leaving_net_worth_unchanged(): void
    {
        $u = $this->user();
        $debtId = $this->actingAs($u)->postJson('/api/debts', [
            'person_name' => 'Lender', 'type' => 'owe', 'amount' => 2000, 'currency' => 'AED', 'date' => '2026-12-01',
        ])->assertCreated()->json('id');
        $this->actingAs($u)->getJson('/api/dashboard/summary?all=1')->assertJsonPath('net_worth_by_currency.0.total', 0);

        $this->actingAs($u)->postJson("/api/debts/$debtId/return", ['amount' => 500])->assertOk();

        $this->actingAs($u)->getJson('/api/dashboard/summary?all=1')
            ->assertJsonPath('cash_in_hand_by_currency.0.total', 1500)
            ->assertJsonPath('total_liabilities_by_currency.0.total', 1500)
            ->assertJsonPath('net_worth_by_currency.0.total', 0);
    }

    public function test_wealth_scenario_6_multiple_partial_repayments_accumulate_correctly(): void
    {
        $u = $this->user();
        $debtId = $this->actingAs($u)->postJson('/api/debts', [
            'person_name' => 'Lender', 'type' => 'owe', 'amount' => 2000, 'currency' => 'AED', 'date' => '2026-12-01',
        ])->assertCreated()->json('id');

        $this->actingAs($u)->postJson("/api/debts/$debtId/return", ['amount' => 300])
            ->assertJsonPath('status', 'partial')->assertJsonPath('returned_amount', 300);
        $this->actingAs($u)->postJson("/api/debts/$debtId/return", ['amount' => 200])
            ->assertJsonPath('status', 'partial')->assertJsonPath('returned_amount', 500);
        $this->actingAs($u)->postJson("/api/debts/$debtId/return", ['amount' => 100])
            ->assertJsonPath('status', 'partial')->assertJsonPath('returned_amount', 600);

        $this->actingAs($u)->getJson('/api/dashboard/summary?all=1')
            ->assertJsonPath('total_liabilities_by_currency.0.total', 1400)
            ->assertJsonPath('net_worth_by_currency.0.total', 0);
    }

    public function test_wealth_scenario_7_fully_repaying_a_loan_settles_it_and_clears_the_liability(): void
    {
        $u = $this->user();
        $debtId = $this->actingAs($u)->postJson('/api/debts', [
            'person_name' => 'Lender', 'type' => 'owe', 'amount' => 2000, 'currency' => 'AED', 'date' => '2026-12-01',
        ])->assertCreated()->json('id');

        $this->actingAs($u)->postJson("/api/debts/$debtId/settle")
            ->assertJsonPath('status', 'settled')->assertJsonPath('returned_amount', 2000);

        $this->actingAs($u)->getJson('/api/dashboard/summary?all=1')
            ->assertJsonPath('cash_in_hand_by_currency', [])
            ->assertJsonPath('total_liabilities_by_currency', [])
            ->assertJsonPath('net_worth_by_currency', []);
    }

    public function test_debt_repayment_history_is_recorded_for_partial_returns_overshoot_and_settle(): void
    {
        $u = $this->user();
        $debtId = $this->actingAs($u)->postJson('/api/debts', [
            'person_name' => 'Lender', 'type' => 'owe', 'amount' => 1000, 'currency' => 'AED', 'date' => '2026-12-01',
        ])->assertCreated()->json('id');

        $this->actingAs($u)->postJson("/api/debts/$debtId/return", ['amount' => 300, 'note' => 'First payment'])->assertOk();
        // Overshoot: only 700 is actually left after the first payment, so even though 900 is sent,
        // the logged repayment must be capped at what was actually applied (700), not the raw input.
        $this->actingAs($u)->postJson("/api/debts/$debtId/return", ['amount' => 900])
            ->assertJsonPath('status', 'settled')->assertJsonPath('returned_amount', 1000);

        $history = $this->actingAs($u)->getJson("/api/debts/$debtId/repayments")->assertOk()->json();
        $this->assertCount(2, $history);
        $this->assertEquals(700, $history[0]['amount']); // newest first
        $this->assertEquals(300, $history[1]['amount']);
        $this->assertSame('First payment', $history[1]['note']);

        // A second, separate debt settled directly (no prior partial returns) must log one
        // lump-sum repayment for the whole remaining balance.
        $debt2Id = $this->actingAs($u)->postJson('/api/debts', [
            'person_name' => 'Lender 2', 'type' => 'owe', 'amount' => 400, 'currency' => 'AED', 'date' => '2026-12-01',
        ])->assertCreated()->json('id');
        $this->actingAs($u)->postJson("/api/debts/$debt2Id/settle")->assertOk();
        $history2 = $this->actingAs($u)->getJson("/api/debts/$debt2Id/repayments")->assertOk()->json();
        $this->assertCount(1, $history2);
        $this->assertEquals(400, $history2[0]['amount']);
        $this->assertSame('Settled in full', $history2[0]['note']);
    }

    public function test_debt_repayment_history_is_owner_scoped(): void
    {
        $owner = $this->user();
        $stranger = $this->user();
        $debtId = $this->actingAs($owner)->postJson('/api/debts', [
            'person_name' => 'Lender', 'type' => 'owe', 'amount' => 100, 'currency' => 'AED', 'date' => '2026-12-01',
        ])->assertCreated()->json('id');
        $this->actingAs($owner)->postJson("/api/debts/$debtId/return", ['amount' => 50])->assertOk();

        $this->actingAs($stranger)->getJson("/api/debts/$debtId/repayments")->assertNotFound();
    }

    public function test_wealth_scenario_8_transfer_between_own_accounts_is_not_yet_a_modeled_feature(): void
    {
        // payment_source is a label on an expense (cash/bank/card/etc.), not a balance the app
        // tracks per account, so there is no "move money from Cash to Bank" transaction to test
        // yet — that needs a real per-account ledger, which this change deliberately didn't add
        // (see the implementation plan). Nothing to assert here until that ledger exists.
        $this->markTestIncomplete('No per-account balance ledger exists yet; "transfer" cannot move money between accounts until one is built.');
    }

    /** The full worked example from the product spec, verified end to end. */
    public function test_wealth_full_worked_example_scenario(): void
    {
        $u = $this->user();
        $api = $this->actingAs($u);

        foreach ([
            ['Person A', 1750, '2026-12-01'],
            ['Person B', 2200, '2026-12-01'],
            ['Person C', 550, '2026-12-01'],
            ['Person D', 2000, '2026-09-19'],
            ['Person E', 2000, '2026-12-18'],
        ] as [$name, $amount, $date]) {
            $api->postJson('/api/debts', [
                'person_name' => $name, 'type' => 'owe', 'amount' => $amount, 'currency' => 'AED', 'date' => $date,
            ])->assertCreated();
        }
        $api->postJson('/api/income', ['amount' => 10000, 'currency' => 'AED', 'source' => 'Salary', 'date' => '2026-12-01'])->assertCreated();

        foreach ([
            ['Salary spending', 10000],
            ['From borrowed A+B+C', 4500],
            ['From borrowed D', 2000],
            ['Tea', 20],
        ] as [$desc, $amount]) {
            $api->postJson('/api/expenses', [
                'description' => $desc, 'amount' => $amount, 'currency' => 'AED', 'date' => '2026-12-19', 'category' => 'Other',
            ])->assertCreated();
        }

        $api->getJson('/api/dashboard/summary?all=1')
            ->assertJsonPath('cash_in_hand_by_currency.0.total', 1980)
            ->assertJsonPath('total_assets_by_currency.0.total', 1980)
            ->assertJsonPath('total_liabilities_by_currency.0.total', 8500)
            ->assertJsonPath('net_worth_by_currency.0.total', -6520);
    }
}
