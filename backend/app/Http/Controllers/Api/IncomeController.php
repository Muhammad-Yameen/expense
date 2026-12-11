<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\IncomeRecord;
use App\Services\PlanLimitService;
use App\Support\Month;
use Illuminate\Http\Request;

class IncomeController extends Controller
{
    public function index(Request $request)
    {
        $request->validate(['month' => ['nullable', 'date_format:Y-m']]);
        $q = $request->user()->incomeRecords();
        if ($request->filled('month')) {
            $q->whereBetween('date', Month::range($request->input('month')));
        }
        return $q->orderByDesc('date')->orderByDesc('id')->get();
    }

    public function store(Request $request, PlanLimitService $limits)
    {
        $data = $request->validate($this->rules());
        $check = $limits->check($request->user(), 'income');
        if (! $check['allowed']) {
            return response()->json(['message' => 'You have reached the free plan limit for income records.', 'error' => 'limit_exceeded'] + $check, 403);
        }
        $record = $request->user()->incomeRecords()->create($data);
        return response()->json($record, 201);
    }

    public function update(Request $request, IncomeRecord $income)
    {
        $this->authorizeOwner($request, $income);
        $income->update($request->validate($this->rules(true)));
        return $income;
    }

    public function destroy(Request $request, IncomeRecord $income)
    {
        $this->authorizeOwner($request, $income);
        $income->delete();
        return response()->noContent();
    }

    private function rules(bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';
        return [
            'amount' => [$req, 'numeric', 'gt:0', 'max:9999999999'],
            'currency' => [$req, 'string', 'max:10'],
            'source' => [$req, 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'date' => [$req, 'date_format:Y-m-d'],
        ];
    }
}
