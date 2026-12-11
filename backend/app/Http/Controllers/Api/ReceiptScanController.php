<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\OcrSetting;
use App\Services\ReceiptOcrService;
use Illuminate\Http\Request;

class ReceiptScanController extends Controller
{
    /** Lets the app know whether to show the Scan feature at all. */
    public function config()
    {
        return ['enabled' => filled(OcrSetting::query()->first()?->api_key)];
    }

    public function scan(Request $request, ReceiptOcrService $ocr)
    {
        $request->validate([
            'photo' => ['required', 'image', 'max:8192'],
        ]);

        try {
            $result = $ocr->parse($request->file('photo'));
        } catch (\RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], $e->getCode() ?: 502);
        }

        return $result;
    }
}
