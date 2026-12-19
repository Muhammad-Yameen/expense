<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\Month;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function summary(Request $request)
    {
        $user = $request->user();
        [$range, $month] = $this->period($request);
        $inRange = fn ($q) => $range ? $q->whereBetween('date', $range) : $q;

        $byCurrency = fn ($q, string $col = 'amount') => $q->selectRaw("currency, SUM($col) as total, COUNT(*) as count")
            ->groupBy('currency')->orderBy('currency')->get()
            ->map(fn ($r) => ['currency' => $r->currency, 'total' => round((float) $r->total, 2), 'count' => (int) $r->count])->values();

        $expenses = $byCurrency($inRange($user->expenses()));
        $income = $byCurrency($inRange($user->incomeRecords()));
        $incomeTotals = $user->incomeRecords()
            ->selectRaw('currency, SUM(amount) as total')
            ->groupBy('currency')
            ->pluck('total', 'currency');
        $expenseTotals = $user->expenses()
            ->selectRaw('currency, SUM(amount) as total')
            ->groupBy('currency')
            ->pluck('total', 'currency');
        // Cash in hand: all-time income minus expenses, minus money lent out, plus money borrowed (outstanding).
        // affects_balance = false means this debt was never from (or into) tracked funds — e.g. money
        // given before using the app — so it's excluded here even though it still counts in full toward
        // the "Owed to me" / "I owe" totals below.
        $outstanding = fn (string $type) => $user->debts()->where('type', $type)->where('status', '!=', 'settled')
            ->where('affects_balance', true)
            ->selectRaw('currency, SUM(amount - returned_amount) as total')->groupBy('currency')->pluck('total', 'currency');
        $lent = $outstanding('owed');
        $borrowed = $outstanding('owe');
        $cash = $incomeTotals->keys()->merge($expenseTotals->keys())->merge($lent->keys())->merge($borrowed->keys())->unique()->sort()
            ->map(fn ($currency) => [
                'currency' => $currency,
                'total' => round((float) ($incomeTotals[$currency] ?? 0) - (float) ($expenseTotals[$currency] ?? 0)
                    - (float) ($lent[$currency] ?? 0) + (float) ($borrowed[$currency] ?? 0), 2),
            ])->values();
        // Net worth: true financial position = cash in hand + what's owed to you - what you owe.
        // A debt with affects_balance=true already cancels out here (it moved cash in hand by the
        // same amount above), so only affects_balance=false debts — never reflected in cash — still
        // need to shift net worth directly: they're a real asset/liability with no offsetting entry.
        $notTracked = fn (string $type) => $user->debts()->where('type', $type)->where('status', '!=', 'settled')
            ->where('affects_balance', false)
            ->selectRaw('currency, SUM(amount - returned_amount) as total')->groupBy('currency')->pluck('total', 'currency');
        $owedUntracked = $notTracked('owed');
        $oweUntracked = $notTracked('owe');
        $netWorth = $incomeTotals->keys()->merge($expenseTotals->keys())->merge($owedUntracked->keys())->merge($oweUntracked->keys())->unique()->sort()
            ->map(fn ($currency) => [
                'currency' => $currency,
                'total' => round((float) ($incomeTotals[$currency] ?? 0) - (float) ($expenseTotals[$currency] ?? 0)
                    + (float) ($owedUntracked[$currency] ?? 0) - (float) ($oweUntracked[$currency] ?? 0), 2),
            ])->values();
        $owed = $byCurrency($inRange($user->debts())->where('type', 'owed')->where('status', '!=', 'settled'), 'amount - returned_amount');
        $owe = $byCurrency($inRange($user->debts())->where('type', 'owe')->where('status', '!=', 'settled'), 'amount - returned_amount');
        $creditCard = $byCurrency($inRange($user->expenses())->where('credit_card_settled', false)
            ->whereHas('paymentSource', fn ($q) => $q->where('type', 'credit_card')));

        $salary = $user->salaryRecords()->where('month', $month)->first();
        $salaryQuery = $user->salaryRecords();
        if ($range) {
            $salaryQuery->whereBetween('month', [substr($range[0], 0, 7), substr($range[1], 0, 7)]);
        }
        $salaryTotals = $salaryQuery
            ->selectRaw('currency, SUM(expected_amount) as expected, SUM(received_amount) as received, COUNT(*) as months')
            ->groupBy('currency')->orderBy('currency')->get()
            ->map(fn ($r) => [
                'currency' => $r->currency,
                'expected_amount' => round((float) $r->expected, 2),
                'received_amount' => round((float) $r->received, 2),
                'months' => (int) $r->months,
            ])->values();

        return [
            'month' => $month,
            'expense_count' => $expenses->sum('count'),
            'expenses_by_currency' => $expenses,
            'income_by_currency' => $income,
            'cash_in_hand_by_currency' => $cash,
            'net_worth_by_currency' => $netWorth,
            'owed_to_me_by_currency' => $owed,
            'i_owe_by_currency' => $owe,
            'credit_card_outstanding_by_currency' => $creditCard,
            'salary' => $salary,
            'salary_totals' => $salaryTotals,
            'recent_expenses' => $inRange($user->expenses())->with('paymentSource:id,name,type')
                ->orderByDesc('date')->orderByDesc('id')->limit(5)->get(),
        ];
    }

    public function expenseByCategory(Request $request)
    {
        [$range] = $this->period($request);
        $query = $request->user()->expenses();
        if ($range) {
            $query->whereBetween('date', $range);
        }

        return $query
            ->selectRaw('category, currency, SUM(amount) as total, COUNT(*) as count')
            ->groupBy('category', 'currency')->orderByDesc('total')->get()
            ->map(fn ($r) => ['category' => $r->category, 'currency' => $r->currency, 'total' => round((float) $r->total, 2), 'count' => (int) $r->count]);
    }

    /** Daily or monthly expense totals for the trend chart (last 6 months). */
    public function monthlyTrend(Request $request)
    {
        $user = $request->user();
        $out = [];
        for ($i = 5; $i >= 0; $i--) {
            $m = now()->startOfMonth()->subMonths($i)->format('Y-m');
            $range = Month::range($m);
            $out[] = [
                'month' => $m,
                'expenses' => round((float) $user->expenses()->whereBetween('date', $range)->where('currency', $user->default_currency)->sum('amount'), 2),
                'income' => round((float) $user->incomeRecords()->whereBetween('date', $range)->where('currency', $user->default_currency)->sum('amount'), 2),
            ];
        }
        return ['currency' => $user->default_currency, 'months' => $out];
    }

    /**
     * The dashboard period: ?month=YYYY-MM (default: this month), ?all=1, or ?from=YYYY-MM-DD&to=YYYY-MM-DD.
     *
     * @return array{0: array{0:string,1:string}|null, 1: string} date range (null = all time) and the month whose salary to show
     */
    private function period(Request $request): array
    {
        $request->validate([
            'month' => ['nullable', 'date_format:Y-m'],
            'all' => ['nullable', 'boolean'],
            'from' => ['nullable', 'date_format:Y-m-d', 'required_with:to'],
            'to' => ['nullable', 'date_format:Y-m-d', 'required_with:from', 'after_or_equal:from'],
        ]);

        if ($request->boolean('all')) {
            return [null, Month::current()];
        }
        if ($request->filled('from')) {
            $to = $request->input('to');
            return [[$request->input('from'), $to], substr($to, 0, 7)];
        }
        $month = $request->input('month', Month::current());
        return [Month::range($month), $month];
    }

    public function salaryHistory(Request $request)
    {
        return $request->user()->salaryRecords()->orderBy('month')->get()->map(fn ($s) => [
            'month' => $s->month,
            'expected_amount' => $s->expected_amount,
            'received_amount' => $s->received_amount,
            'currency' => $s->currency,
            'status' => $s->status,
            'shortfall' => max(0, round($s->expected_amount - $s->received_amount, 2)),
        ]);
    }
}
