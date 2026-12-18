<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Support\Collection;

/**
 * Read-only access to config/policies.php — the single source of truth for every legal
 * document (Privacy Policy, Terms and Conditions, etc.) shown in the web app's footer and
 * the mobile app's "Legal & Policies" settings section. No admin UI, no database table: edit
 * that config file to change wording.
 */
class PolicyController extends Controller
{
    private function active(): Collection
    {
        return collect(config('policies', []))
            ->filter(fn (array $p) => (bool) ($p['isActive'] ?? false))
            ->sortBy('displayOrder')
            ->values();
    }

    /** GET /public/policies — every active policy, sorted for display, without the full HTML body. */
    public function index()
    {
        return $this->active()->map(fn (array $p) => collect($p)->except('content'))->values();
    }

    /** GET /public/policies/{slug} — one active policy, HTML content included. */
    public function show(string $slug)
    {
        $policy = $this->active()->firstWhere('slug', $slug);

        if (! $policy) {
            return response()->json(['message' => 'Policy not found.'], 404);
        }

        return $policy;
    }
}
