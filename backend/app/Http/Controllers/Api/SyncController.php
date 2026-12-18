<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Debt;
use App\Models\Expense;
use App\Models\IncomeRecord;
use App\Models\PaymentSource;
use App\Models\SalaryRecord;
use App\Services\DefaultUserData;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Throwable;

/**
 * One generic sync endpoint for every offline-first module instead of forking near-identical
 * pull/push pairs per controller. The mobile app's local SQLite mirror is the primary store;
 * this is just where it reconciles with the server, keyed by a client-generated UUID so
 * retried pushes are naturally idempotent (upsert by (user_id, uuid), never by auto-increment id).
 */
class SyncController extends Controller
{
    private const REGISTRY = [
        'categories' => Category::class,
        'payment_sources' => PaymentSource::class,
        'expenses' => Expense::class,
        'income_records' => IncomeRecord::class,
        'debts' => Debt::class,
        'salary_records' => SalaryRecord::class,
    ];

    private const FIELDS = [
        'categories' => ['name', 'icon', 'color'],
        'payment_sources' => ['name', 'type', 'icon', 'color', 'is_default', 'billing_date'],
        'expenses' => ['description', 'amount', 'currency', 'date', 'category', 'notes', 'payment_source_id', 'credit_card_settled'],
        'income_records' => ['amount', 'currency', 'source', 'description', 'date'],
        'debts' => ['person_name', 'type', 'amount', 'affects_balance', 'returned_amount', 'currency', 'status', 'date', 'reason', 'settled_at'],
        'salary_records' => ['month', 'expected_amount', 'received_amount', 'currency', 'status', 'notes', 'received_date'],
    ];

    /**
     * Fields cast as a plain DATE (`date:Y-m-d`), not a datetime — the DB column itself is DATE,
     * which MySQL in strict mode rejects outright if ever given a full timestamp string. Both
     * serialize() (outgoing) and applyRow() (incoming) use this list, for opposite reasons: a
     * Carbon instance read straight off the model JSON-encodes as a full ISO datetime regardless
     * of the cast's display format, so these must be explicitly reformatted before they leave the
     * server; a client that already has one of those malformed strings cached locally (from
     * before this was fixed) needs it corrected back to a plain date before it can ever be saved
     * again, or it fails with "Incorrect date value" every time, forever.
     */
    private const DATE_ONLY_FIELDS = [
        'expenses' => ['date'],
        'income_records' => ['date'],
        'debts' => ['date'],
        'salary_records' => ['received_date'],
    ];

    /**
     * since=null → the full current dataset (first login / fresh install): only live rows.
     * since=<cursor> → an incremental pull: everything touched since then, tombstones included,
     * so the client can mark its own local copies deleted instead of re-fetching everything.
     */
    public function pull(Request $request, string $module)
    {
        $modelClass = $this->resolveModule($module);
        $data = $request->validate(['since' => ['nullable', 'date']]);
        $user = $request->user();

        // Pre-existing accounts from before registration started seeding these outright
        // (PaymentSourceController::index() did this lazily) — mirrored here since the
        // mobile app pulls through this endpoint instead of that one.
        if ($module === 'payment_sources' && ! $user->paymentSources()->exists()) {
            $user->paymentSources()->createMany(DefaultUserData::PAYMENT_SOURCES);
        }

        $query = $modelClass::withTrashed()->where('user_id', $user->id);
        if ($data['since'] ?? null) {
            $query->where('updated_at', '>', $data['since']);
        } else {
            $query->whereNull('deleted_at');
        }

        $fields = self::FIELDS[$module];
        $rows = $query->orderBy('id')->get()->map(fn ($row) => $this->serialize($row, $fields, $module));

        return ['data' => $rows, 'server_time' => now()->toISOString()];
    }

    /**
     * Upserts a batch of locally-changed rows by UUID. Conflict rule: last-write-wins by
     * updated_at — if the server's copy is newer than what the client last saw, the server
     * wins and its current row is handed back so the client overwrites its local copy instead
     * of clobbering a change it never saw (e.g. made from a second device).
     */
    public function push(Request $request, string $module)
    {
        $modelClass = $this->resolveModule($module);
        $fields = self::FIELDS[$module];
        // validate() only asserts shape and would otherwise strip every field not named in its
        // own rules — the real per-module field values are read straight off the request instead.
        $request->validate([
            'rows' => ['required', 'array', 'max:200'],
            'rows.*.uuid' => ['required', 'uuid'],
            'rows.*.updated_at' => ['required', 'date'],
            'rows.*.deleted' => ['boolean'],
        ]);
        $user = $request->user();
        $results = [];

        foreach ($request->input('rows', []) as $incoming) {
            try {
                $results[] = $this->applyRow($modelClass, $fields, $module, $user->id, $incoming);
            } catch (Throwable $e) {
                $results[] = ['uuid' => $incoming['uuid'], 'status' => 'rejected', 'message' => $e->getMessage()];
            }
        }

        return ['results' => $results, 'server_time' => now()->toISOString()];
    }

    private function applyRow(string $modelClass, array $fields, string $module, int $userId, array $incoming): array
    {
        /** @var Model|null $existing */
        $existing = $modelClass::withTrashed()->where('user_id', $userId)->where('uuid', $incoming['uuid'])->first();
        $clientUpdatedAt = Carbon::parse($incoming['updated_at']);
        $deleted = ! empty($incoming['deleted']);

        if ($existing && $existing->updated_at && $existing->updated_at->gt($clientUpdatedAt)) {
            return ['uuid' => $incoming['uuid'], 'status' => 'conflict', 'row' => $this->serialize($existing, $fields, $module)];
        }

        $isNew = ! $existing;
        if ($isNew) {
            // A tombstone for a row the server never had (e.g. created and deleted entirely offline) — nothing to do.
            if ($deleted) {
                return ['uuid' => $incoming['uuid'], 'status' => 'accepted'];
            }
            $existing = new $modelClass();
            $existing->user_id = $userId;
            $existing->uuid = $incoming['uuid'];
        } elseif ($existing->trashed() && ! $deleted) {
            $existing->restore();
        }

        $values = array_intersect_key($incoming, array_flip($fields));
        if ($module === 'expenses' && array_key_exists('payment_source_id', $values)) {
            // The client only ever knows payment sources by uuid (its local identity for them);
            // translate to this user's server-side integer id before it hits the FK column.
            $values['payment_source_id'] = $this->resolvePaymentSourceId($userId, $values['payment_source_id']);
        }
        foreach (self::DATE_ONLY_FIELDS[$module] ?? [] as $dateField) {
            // Self-heals a client that still has a pre-fix full-datetime string cached locally
            // (see DATE_ONLY_FIELDS) — without this it can never push that row again, since the
            // DATE column rejects it every single time no matter how many uuids it's retried with.
            if (array_key_exists($dateField, $values) && $values[$dateField] !== null) {
                $values[$dateField] = Carbon::parse($values[$dateField])->toDateString();
            }
        }
        $existing->fill($values);
        $this->applyDerived($module, $existing);

        try {
            $existing->save();
        } catch (\Illuminate\Database\QueryException $e) {
            // QueryException::getMessage() always appends the full SQL ("... (SQL: insert into
            // `expenses` (`uuid`, ...) values (...))"), so every insert on these tables mentions
            // "uuid" in the message regardless of what actually failed — checking the message
            // text wrongly treated ANY insert failure as a uuid collision, endlessly reassigning
            // uuids without ever fixing (or even surfacing) the real cause. errorInfo is the raw
            // driver error ([SQLSTATE, driver code, driver message]) with no SQL attached, so it
            // actually distinguishes a genuine duplicate-key hit from anything else.
            [, $driverCode, $driverMessage] = $e->errorInfo ?? [null, null, ''];
            $isDuplicateKey = $driverCode === 1062 || str_contains((string) $driverMessage, 'UNIQUE constraint failed');
            if (! $isNew || ! $isDuplicateKey || ! str_contains((string) $driverMessage, 'uuid')) {
                throw $e;
            }
            // The lookup above found nothing for this user, but the uuid column's global unique
            // index rejected the insert anyway, so a row with this exact uuid exists somewhere.
            $winner = $modelClass::withTrashed()->where('user_id', $userId)->where('uuid', $incoming['uuid'])->first();
            if ($winner) {
                // It's this same account's own row: a concurrent push (a second device, a
                // retried request, an overlapping sync pass) created it in the gap between our
                // lookup and this insert. Apply this update on top of it instead of failing.
                $existing = $winner;
                if ($existing->trashed() && ! $deleted) {
                    $existing->restore();
                }
                $existing->fill($values);
                $this->applyDerived($module, $existing);
                $existing->save();
            } else {
                // The uuid belongs to a DIFFERENT account entirely (a client-side uuid can
                // collide with another device/account's — e.g. data that leaked across
                // accounts before that was fixed client-side). This id can never be accepted
                // for this account no matter how many times it's retried as-is; tell the client
                // so it can give the row a fresh uuid and push it again as the new record it
                // actually is here, instead of rejecting it forever.
                return [
                    'uuid' => $incoming['uuid'],
                    'status' => 'rejected',
                    'reason' => 'duplicate_uuid',
                    'message' => 'This id is already used by a different account — it will be re-sent with a new id.',
                ];
            }
        }

        if ($deleted && ! $existing->trashed()) {
            $existing->delete();
        }

        return ['uuid' => $incoming['uuid'], 'status' => 'accepted', 'row' => $this->serialize($existing->fresh(), $fields, $module)];
    }

    /** The client sends/expects payment_source_id as a uuid; the expenses table's FK is the server's integer id. */
    private function resolvePaymentSourceId(int $userId, ?string $uuid): ?int
    {
        if ($uuid === null) {
            return null;
        }
        return PaymentSource::withTrashed()->where('user_id', $userId)->where('uuid', $uuid)->value('id');
    }

    /** Status/settled_at are always fully derived from the amount fields — recomputed here as a safety net against a buggy or tampered client, mirroring Debt::recomputeStatus() / SalaryRecord::statusFor(). */
    private function applyDerived(string $module, Model $row): void
    {
        match ($module) {
            'debts' => $row->recomputeStatus(),
            'salary_records' => $row->status = SalaryRecord::statusFor((float) $row->expected_amount, (float) $row->received_amount),
            default => null,
        };
    }

    private function serialize(Model $row, array $fields, string $module): array
    {
        $out = ['uuid' => $row->uuid, 'updated_at' => $row->updated_at?->toISOString(), 'deleted' => $row->deleted_at !== null];
        $dateOnlyFields = self::DATE_ONLY_FIELDS[$module] ?? [];
        foreach ($fields as $f) {
            $value = $row->{$f};
            // A date-cast attribute is a Carbon instance; JSON-encoding it directly ignores the
            // cast's own display format and always emits a full ISO datetime (see
            // DATE_ONLY_FIELDS) — reformat it explicitly so the client only ever receives a
            // plain date for these, never something it can't save back later.
            $out[$f] = in_array($f, $dateOnlyFields, true) && $value instanceof Carbon ? $value->toDateString() : $value;
        }
        if ($module === 'expenses') {
            $out['payment_source_id'] = $row->payment_source_id
                ? PaymentSource::withTrashed()->whereKey($row->payment_source_id)->value('uuid')
                : null;
        }
        return $out;
    }

    private function resolveModule(string $module): string
    {
        abort_unless(isset(self::REGISTRY[$module]), 404, 'Unknown sync module.');
        return self::REGISTRY[$module];
    }
}
