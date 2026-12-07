<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SalaryRecord;
use App\Services\PlanLimitService;
use Illuminate\Http\Request;

class SalaryController extends Controller
{
    public function index(Request $request)
    {
        return $request->user()->salaryRecords()->orderByDesc('month')->get();
    }

    /**
     * One record per month. Adding to a month that already has a record
     * adds the received amount to it (for salaries paid in parts).
     */
    public function store(Request $request, PlanLimitService $limits)
    {
        $data = $request->validate([
            'month' => ['required', 'date_format:Y-m'],
            'expected_amount' => ['required', 'numeric', 'gt:0'],
            'received_amount' => ['nullable', 'numeric', 'min:0'],
            'currency' => ['required', 'string', 'max:10'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'received_date' => ['nullable', 'date_format:Y-m-d'],
        ]);
        $user = $request->user();
        $existing = $user->salaryRecords()->where('month', $data['month'])->first();

        if ($existing) {
            $received = $existing->received_amount + ($data['received_amount'] ?? 0);
            $existing->update([
                'expected_amount' => $data['expected_amount'],
                'received_amount' => $received,
                'currency' => $data['currency'],
                'status' => SalaryRecord::statusFor($data['expected_amount'], $received),
                'notes' => $data['notes'] ?? $existing->notes,
                'received_date' => $data['received_date'] ?? $existing->received_date,
            ]);
            return response()->json($existing->fresh());
        }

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
            'month' => ['sometimes', 'date_format:Y-m'],
            'expected_amount' => ['sometimes', 'numeric', 'gt:0'],
            'received_amount' => ['sometimes', 'numeric', 'min:0'],
            'currency' => ['sometimes', 'string', 'max:10'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'received_date' => ['nullable', 'date_format:Y-m-d'],
        ]);
        if (isset($data['month']) && $request->user()->salaryRecords()
            ->where('month', $data['month'])->where('id', '!=', $salary->id)->exists()) {
            return response()->json(['message' => 'There is already a salary record for that month.', 'errors' => ['month' => ['There is already a salary record for that month.']]], 422);
        }
        $salary->fill($data);
        $salary->status = SalaryRecord::statusFor($salary->expected_amount, $salary->received_amount);
        $salary->save();
        return $salary;
    }

    public function destroy(Request $request, SalaryRecord $salary)
    {
        $this->authorizeOwner($request, $salary);
        $salary->delete();
        return response()->noContent();
    }
}
