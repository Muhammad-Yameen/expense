<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\PaymentSource;
use App\Services\PlanLimitService;
use App\Support\Month;
use Illuminate\Http\Request;

class ExpenseController extends Controller
{
    public function index(Request $request)
    {
        $request->validate([
            'month' => ['nullable', 'date_format:Y-m'],
            'category' => ['nullable', 'string'],
            'payment_source_id' => ['nullable', 'integer'],
        ]);
        $q = $request->user()->expenses()->with('paymentSource:id,name,type');
        if ($request->filled('month')) {
            $q->whereBetween('date', Month::range($request->input('month')));
        }
        if ($request->filled('category')) {
            $q->where('category', $request->input('category'));
        }
        if ($request->filled('payment_source_id')) {
            $q->where('payment_source_id', $request->input('payment_source_id'));
        }
        return $q->orderByDesc('date')->orderByDesc('id')->get();
    }

    public function store(Request $request, PlanLimitService $limits)
    {
        $data = $request->validate($this->rules());
        $check = $limits->check($request->user(), 'expenses');
        if (! $check['allowed']) {
            return response()->json(['message' => 'You have reached the free plan limit for expenses.', 'error' => 'limit_exceeded'] + $check, 403);
        }
        $source = $this->source($request, $data['payment_source_id'] ?? null);
        $data['credit_card_settled'] = $source?->type !== 'credit_card';

        $expense = $request->user()->expenses()->create($data);
        return response()->json($expense->load('paymentSource:id,name,type'), 201);
    }

    public function show(Request $request, Expense $expense)
    {
        $this->authorizeOwner($request, $expense);
        return $expense->load('paymentSource:id,name,type');
    }

    public function update(Request $request, Expense $expense)
    {
        $this->authorizeOwner($request, $expense);
        $data = $request->validate($this->rules(true) + ['credit_card_settled' => ['sometimes', 'boolean']]);
        if (array_key_exists('payment_source_id', $data) && ! array_key_exists('credit_card_settled', $data)) {
            $source = $this->source($request, $data['payment_source_id']);
            $data['credit_card_settled'] = $source?->type !== 'credit_card';
        }
        $expense->update($data);
        return $expense->load('paymentSource:id,name,type');
    }

    public function destroy(Request $request, Expense $expense)
    {
        $this->authorizeOwner($request, $expense);
        $expense->delete();
        return response()->noContent();
    }

    private function rules(bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';
        return [
            'description' => [$req, 'string', 'max:255'],
            'amount' => [$req, 'numeric', 'gt:0', 'max:9999999999'],
            'currency' => [$req, 'string', 'max:10'],
            'date' => [$req, 'date_format:Y-m-d'],
            'category' => [$req, 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'payment_source_id' => ['nullable', 'integer'],
        ];
    }

    private function source(Request $request, $id): ?PaymentSource
    {
        if (! $id) {
            return null;
        }
        // Only the user's own payment sources can be used.
        return $request->user()->paymentSources()->findOrFail($id);
    }
}
