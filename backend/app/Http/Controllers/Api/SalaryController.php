<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SalaryRecord;
use App\Services\PlanLimitService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SalaryController extends Controller
{
    public function index(Request $request)
    {
        return $request->user()->salaryRecords()->orderByDesc('month')->get();
    }

    public function store(Request $request, PlanLimitService $limits)
    {
        $data = $request->validate([
            'month' => ['required', 'date_format:Y-m', Rule::unique('salary_records', 'month')->where('user_id', $request->user()->id)],
            'expected_amount' => ['required', 'numeric', 'gt:0'],
            'received_amount' => ['nullable', 'numeric', 'min:0'],
            'currency' => ['required', 'string', 'max:10'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'received_date' => ['nullable', 'date_format:Y-m-d'],
        ]);
        $user = $request->user();

        $check = $limits->check($user, 'salary');
        if (! $check['allowed']) {
            return response()->json(['message' => 'You have reached the free plan limit for salary records.', 'error' => 'limit_exceeded'] + $check, 403);
        }

        $received = $data['received_amount'] ?? 0;
        $record = $user->salaryRecords()->create($data + [
            'received_amount' => $received,
            'status' => SalaryRecord::statusFor($data['expected_amount'], $received),
        ]);
        return response()->json($record, 201);
    }

    public function show(Request $request, SalaryRecord $salary)
    {
        $this->authorizeOwner($request, $salary);
        return $salary;
    }

    public function update(Request $request, SalaryRecord $salary)
    {
        $this->authorizeOwner($request, $salary);
        $data = $request->validate([
            'month' => ['sometimes', 'date_format:Y-m', Rule::unique('salary_records', 'month')->where('user_id', $request->user()->id)->ignore($salary->id)],
            'expected_amount' => ['sometimes', 'numeric', 'gt:0'],
            'received_amount' => ['sometimes', 'numeric', 'min:0'],
            'currency' => ['sometimes', 'string', 'max:10'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'received_date' => ['nullable', 'date_format:Y-m-d'],
        ]);
        $salary->fill($data);
        $salary->status = SalaryRecord::statusFor($salary->expected_amount, $salary->received_amount);
        $salary->save();
        return $salary;
    }

    public function addPayment(Request $request, SalaryRecord $salary)
    {
        $this->authorizeOwner($request, $salary);
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0'],
            'received_date' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $due = round((float) $salary->expected_amount - (float) $salary->received_amount, 2);
        $amount = round((float) $data['amount'], 2);
        if ($due <= 0) {
            return response()->json(['message' => 'This salary is already paid in full.', 'errors' => ['amount' => ['This salary is already paid in full.']]], 422);
        }
        if ($amount > $due) {
            return response()->json(['message' => 'Payment exceeds the remaining balance.', 'errors' => ['amount' => ['Payment cannot exceed the remaining balance of '.$due.'.']]], 422);
        }

        $received = round((float) $salary->received_amount + $amount, 2);
        $salary->update([
            'received_amount' => $received,
            'status' => SalaryRecord::statusFor((float) $salary->expected_amount, $received),
            'received_date' => $data['received_date'] ?? $salary->received_date,
        ]);

        return response()->json($salary->fresh());
    }

    public function destroy(Request $request, SalaryRecord $salary)
    {
        $this->authorizeOwner($request, $salary);
        $salary->delete();
        return response()->noContent();
    }
}
