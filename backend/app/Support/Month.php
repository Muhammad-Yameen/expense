<?php

namespace App\Support;

use Carbon\CarbonImmutable;

class Month
{
    public static function current(): string
    {
        return now()->format('Y-m');
    }

    /** @return array{0:string,1:string} first and last day of a YYYY-MM month */
    public static function range(string $month): array
    {
        $start = CarbonImmutable::createFromFormat('!Y-m', $month);
        return [$start->format('Y-m-d'), $start->endOfMonth()->format('Y-m-d')];
    }
}
