<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Debt;
use App\Models\DebtRepayment;
use App\Services\PlanLimitService;
use Illuminate\Http\Request;

class DebtController extends Controller
{
    public function index(Request $request)
    {
        $request->validate([
            'type' => ['nullable', 'in:owe,owed'],
            'status' => ['nullable', 'in:pending,partial,settled'],
        ]);
        $q = $request->user()->debts();
        if ($request->filled('type')) $q->where('type', $request->input('type'));
        if ($request->filled('status')) $q->where('status', $request->input('status'));
        return $q->orderByDesc('date')->orderByDesc('id')->get();
    }

    public function store(Request $request, PlanLimitService $limits)
    {
        $data = $request->validate($this->rules());
        $check = $limits->check($request->user(), 'debts');
        if (! $check['allowed']) {
            return response()->json(['message' => 'You have reached the free plan limit for debts.', 'error' => 'limit_exceeded'] + $check, 403);
        }
        $data += ['affects_balance' => true];
        $debt = $request->user()->debts()->create($data + ['status' => 'pending', 'returned_amount' => 0]);
        return response()->json($debt, 201);
    }

    public function show(Request $request, Debt $debt)
    {
        $this->authorizeOwner($request, $debt);
        return $debt;
    }

    public function update(Request $request, Debt $debt)
    {
        $this->authorizeOwner($request, $debt);
        $debt->fill($request->validate($this->rules(true)));
        $debt->recomputeStatus();
        $debt->save();
        return $debt;
    }

    public function destroy(Request $request, Debt $debt)
    {
        $this->authorizeOwner($request, $debt);
        $debt->delete();
        return response()->noContent();
    }

    public function settle(Request $request, Debt $debt)
    {
        $this->authorizeOwner($request, $debt);
        $remaining = round($debt->amount - $debt->returned_amount, 2);
        if ($remaining > 0) {
            $debt->repayments()->create(['user_id' => $request->user()->id, 'amount' => $remaining, 'date' => now()->format('Y-m-d'), 'note' => 'Settled in full']);
        }
        $debt->update(['returned_amount' => $debt->amount, 'status' => 'settled', 'settled_at' => now()]);
        return $debt;
    }

    /** Record a partial (or full) repayment, logging the amount actually applied (capped at what's still owed) as a repayment-history row. */
    public function recordReturn(Request $request, Debt $debt)
    {
        $this->authorizeOwner($request, $debt);
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0'],
            'date' => ['nullable', 'date_format:Y-m-d'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);
        $applied = round(min($debt->amount - $debt->returned_amount, $data['amount']), 2);
        $debt->returned_amount = min($debt->amount, round($debt->returned_amount + $data['amount'], 2));
        $debt->recomputeStatus();
        $debt->save();
        if ($applied > 0) {
            $debt->repayments()->create([
                'user_id' => $request->user()->id,
                'amount' => $applied,
                'date' => $data['date'] ?? now()->format('Y-m-d'),
                'note' => $data['note'] ?? null,
            ]);
        }
        return $debt;
    }

    /** Repayment history for one debt, newest first. */
    public function repayments(Request $request, Debt $debt)
    {
        $this->authorizeOwner($request, $debt);
        return $debt->repayments;
    }

    private function rules(bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';
        return [
            'person_name' => [$req, 'string', 'max:255'],
            'type' => [$req, 'in:owe,owed'],
            'amount' => [$req, 'numeric', 'gt:0', 'max:9999999999'],
            'affects_balance' => ['sometimes', 'boolean'],
            'currency' => [$req, 'string', 'max:10'],
            'date' => [$req, 'date_format:Y-m-d'],
            'reason' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
