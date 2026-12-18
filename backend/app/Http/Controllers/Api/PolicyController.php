<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\OcrSetting;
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

        $policy['content'] = $this->resolveOcrBranches($policy['content']);

        return $policy;
    }

    /**
     * Strips whichever of {{OCR_ENABLED}}...{{/OCR_ENABLED}} / {{OCR_DISABLED}}...{{/OCR_DISABLED}}
     * doesn't match whether an admin has actually added an OCR.space API key — the same check
     * ReceiptScanController uses for /receipts/scan-config — so the policy text never claims the
     * receipt-scan integration is active when it isn't configured.
     */
    private function resolveOcrBranches(string $content): string
    {
        $enabled = filled(OcrSetting::query()->first()?->api_key);

        $content = preg_replace('/\{\{OCR_ENABLED\}\}(.*?)\{\{\/OCR_ENABLED\}\}/s', $enabled ? '$1' : '', $content);
        $content = preg_replace('/\{\{OCR_DISABLED\}\}(.*?)\{\{\/OCR_DISABLED\}\}/s', $enabled ? '' : '$1', $content);

        return trim($content);
    }
}
