<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PaymentSource;
use App\Services\DefaultUserData;
use App\Services\PlanLimitService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PaymentSourceController extends Controller
{
    private const TYPES = 'in:cash,debit_card,credit_card,bank_transfer,other';

    public function index(Request $request)
    {
        $user = $request->user();
        if (! $user->paymentSources()->exists()) {
            $user->paymentSources()->createMany(DefaultUserData::PAYMENT_SOURCES);
        }
        return $user->paymentSources()->orderBy('id')->get()->map(fn ($s) => $this->format($s));
    }

    public function store(Request $request, PlanLimitService $limits)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'type' => ['required', self::TYPES],
            'icon' => ['nullable', 'string', 'max:16'],
            'color' => ['nullable', 'string', 'max:16'],
            'is_default' => ['sometimes', 'boolean'],
            'billing_date' => ['nullable', 'integer', 'between:1,31'],
        ]);
        $check = $limits->check($request->user(), 'payment_sources');
        if (! $check['allowed']) {
            return response()->json(['message' => 'You have reached the free plan limit for payment methods.', 'error' => 'limit_exceeded'] + $check, 403);
        }
        $data['icon'] ??= DefaultUserData::TYPE_ICONS[$data['type']];
        $data['color'] ??= DefaultUserData::TYPE_COLORS[$data['type']];

        $source = DB::transaction(function () use ($request, $data) {
            if (! empty($data['is_default'])) {
                $request->user()->paymentSources()->update(['is_default' => false]);
            }
            return $request->user()->paymentSources()->create($data);
        });
        return response()->json($this->format($source), 201);
    }

    public function show(Request $request, PaymentSource $paymentSource)
    {
        $this->authorizeOwner($request, $paymentSource);
        return $this->format($paymentSource);
    }

    public function update(Request $request, PaymentSource $paymentSource)
    {
        $this->authorizeOwner($request, $paymentSource);
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:100'],
            'type' => ['sometimes', self::TYPES],
            'icon' => ['sometimes', 'string', 'max:16'],
            'color' => ['sometimes', 'string', 'max:16'],
            'is_default' => ['sometimes', 'boolean'],
            'billing_date' => ['nullable', 'integer', 'between:1,31'],
        ]);
        DB::transaction(function () use ($request, $paymentSource, $data) {
            if (! empty($data['is_default'])) {
                $request->user()->paymentSources()->where('id', '!=', $paymentSource->id)->update(['is_default' => false]);
            }
            $paymentSource->update($data);
        });
        return $this->format($paymentSource->fresh());
    }

    public function destroy(Request $request, PaymentSource $paymentSource)
    {
        $this->authorizeOwner($request, $paymentSource);
        $paymentSource->delete();
        return response()->noContent();
    }

    /** Mark every unpaid expense on a credit card as paid off. */
    public function settle(Request $request, PaymentSource $paymentSource)
    {
        $this->authorizeOwner($request, $paymentSource);
        $query = $request->user()->expenses()
            ->where('payment_source_id', $paymentSource->id)
            ->where('credit_card_settled', false);

        $totals = $this->totalsByCurrency((clone $query));
        $count = (clone $query)->count();
        $query->update(['credit_card_settled' => true]);

        return ['settled_count' => $count, 'total_by_currency' => $totals];
    }

    private function totalsByCurrency($query): array
    {
        return $query->selectRaw('currency, SUM(amount) as total')->groupBy('currency')->get()
            ->map(fn ($r) => ['currency' => $r->currency, 'total' => round((float) $r->total, 2)])->all();
    }

    private function format(PaymentSource $s): array
    {
        $outstanding = [];
        if ($s->type === 'credit_card') {
            $outstanding = $this->totalsByCurrency(
                \App\Models\Expense::where('payment_source_id', $s->id)->where('credit_card_settled', false)
            );
        }
        return $s->toArray() + ['outstanding_by_currency' => $outstanding];
    }
}
