<?php

namespace App\Services;

use App\Models\OcrSetting;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Sends a receipt photo to OCR.space and pulls an amount, date and vendor
 * name out of the recognized text with a few heuristics. OCR.space is a
 * hosted OCR API — no native/on-device OCR module is set up in this app.
 * The API key is admin-managed (ocr_settings table), not an env var: see
 * AdminController::ocrSettings / updateOcrSettings.
 */
class ReceiptOcrService
{
    private const ENDPOINT = 'https://api.ocr.space/parse/image';

    /** @return array{amount: float|null, date: string|null, vendor: string|null, raw_text: string} */
    public function parse(UploadedFile $file): array
    {
        $apiKey = OcrSetting::query()->first()?->api_key;
        if (blank($apiKey)) {
            throw new \RuntimeException('Receipt scanning is not set up yet.', 503);
        }

        $response = Http::timeout(25)->attach('file', $file->get(), 'receipt.jpg')->post(self::ENDPOINT, [
            'apikey' => $apiKey,
            'OCREngine' => 2,
            'scale' => 'true',
            'isTable' => 'true',
        ]);

        if (! $response->successful()) {
            Log::warning('OCR.space request failed', ['status' => $response->status()]);
            throw new \RuntimeException('The OCR service could not be reached.');
        }

        $body = $response->json();
        if (! empty($body['IsErroredOnProcessing'])) {
            $message = is_array($body['ErrorMessage'] ?? null) ? ($body['ErrorMessage'][0] ?? null) : ($body['ErrorMessage'] ?? null);
            throw new \RuntimeException($message ?: 'The OCR service could not read this photo.');
        }

        $text = $body['ParsedResults'][0]['ParsedText'] ?? '';
        $lines = array_values(array_filter(array_map('trim', explode("\n", $text)), fn ($l) => $l !== ''));

        return [
            'amount' => $this->extractAmount($lines),
            'date' => $this->extractDate($text),
            'vendor' => $lines[0] ?? null,
            'raw_text' => $text,
        ];
    }

    private function extractAmount(array $lines): ?float
    {
        $numberPattern = '[\d,]+\.\d{2}';
        $totalKeywords = '/\b(grand\s*total|total\s*due|amount\s*due|balance\s*due|total)\b/i';

        foreach ($lines as $line) {
            if (preg_match($totalKeywords, $line) && preg_match("/{$numberPattern}/", $line, $m)) {
                return (float) str_replace(',', '', $m[0]);
            }
        }

        // No labeled total found — fall back to the largest money-looking number on the receipt.
        $amounts = [];
        foreach ($lines as $line) {
            if (preg_match_all("/{$numberPattern}/", $line, $m)) {
                foreach ($m[0] as $n) $amounts[] = (float) str_replace(',', '', $n);
            }
        }

        return $amounts ? max($amounts) : null;
    }

    private function extractDate(string $text): ?string
    {
        $patterns = [
            '/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/' => fn ($m) => [$m[1], $m[2], $m[3]],
            '/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/' => fn ($m) => [$m[3], $m[2], $m[1]],
            '/\b(\d{1,2})-(\d{1,2})-(\d{4})\b/' => fn ($m) => [$m[3], $m[2], $m[1]],
        ];

        foreach ($patterns as $pattern => $toYmd) {
            if (preg_match($pattern, $text, $m)) {
                [$y, $mo, $d] = $toYmd($m);
                $ts = mktime(0, 0, 0, (int) $mo, (int) $d, (int) $y);
                if ($ts !== false) return date('Y-m-d', $ts);
            }
        }

        return null;
    }
}
