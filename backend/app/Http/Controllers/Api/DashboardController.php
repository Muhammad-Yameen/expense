<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\Month;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function summary(Request $request)
    {
        $request->validate(['month' => ['nullable', 'date_format:Y-m']]);
        $user = $request->user();
        $month = $request->input('month', Month::current());
        $range = Month::range($month);

        $byCurrency = fn ($q, string $col = 'amount') => $q->selectRaw("currency, SUM($col) as total, COUNT(*) as count")
            ->groupBy('currency')->orderBy('currency')->get()
            ->map(fn ($r) => ['currency' => $r->currency, 'total' => round((float) $r->total, 2), 'count' => (int) $r->count])->values();

        $expenses = $byCurrency($user->expenses()->whereBetween('date', $range));
        $income = $byCurrency($user->incomeRecords()->whereBetween('date', $range));
        $incomeTotals = $user->incomeRecords()
            ->selectRaw('currency, SUM(amount) as total')
            ->groupBy('currency')
            ->pluck('total', 'currency');
        $expenseTotals = $user->expenses()
            ->selectRaw('currency, SUM(amount) as total')
            ->groupBy('currency')
            ->pluck('total', 'currency');
        $wealth = $incomeTotals->keys()->merge($expenseTotals->keys())->unique()->sort()
            ->map(fn ($currency) => [
                'currency' => $currency,
                'total' => round((float) ($incomeTotals[$currency] ?? 0) - (float) ($expenseTotals[$currency] ?? 0), 2),
            ])->values();
        $owed = $byCurrency($user->debts()->where('type', 'owed')->where('status', '!=', 'settled'), 'amount - returned_amount');
        $owe = $byCurrency($user->debts()->where('type', 'owe')->where('status', '!=', 'settled'), 'amount - returned_amount');
        $creditCard = $byCurrency($user->expenses()->where('credit_card_settled', false)
            ->whereHas('paymentSource', fn ($q) => $q->where('type', 'credit_card')));

        $salary = $user->salaryRecords()->where('month', $month)->first();

        return [
            'month' => $month,
            'expense_count' => $expenses->sum('count'),
            'expenses_by_currency' => $expenses,
            'income_by_currency' => $income,
            'wealth_by_currency' => $wealth,
            'owed_to_me_by_currency' => $owed,
            'i_owe_by_currency' => $owe,
            'credit_card_outstanding_by_currency' => $creditCard,
            'salary' => $salary,
            'recent_expenses' => $user->expenses()->with('paymentSource:id,name,type')
                ->orderByDesc('date')->orderByDesc('id')->limit(5)->get(),
        ];
    }

    public function expenseByCategory(Request $request)
    {
        $request->validate(['month' => ['nullable', 'date_format:Y-m']]);
        $range = Month::range($request->input('month', Month::current()));

        return $request->user()->expenses()->whereBetween('date', $range)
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
