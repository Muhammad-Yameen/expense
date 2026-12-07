<?php

namespace App\Services;

use App\Models\User;

/** Categories and payment sources every new account starts with. */
class DefaultUserData
{
    public const CATEGORIES = [
        ['name' => 'Food', 'icon' => '🍔', 'color' => '#f97316'],
        ['name' => 'Transport', 'icon' => '🚗', 'color' => '#3b82f6'],
        ['name' => 'Utilities', 'icon' => '💡', 'color' => '#eab308'],
        ['name' => 'Entertainment', 'icon' => '🎬', 'color' => '#a855f7'],
        ['name' => 'Health', 'icon' => '❤️', 'color' => '#ef4444'],
        ['name' => 'Shopping', 'icon' => '🛍️', 'color' => '#ec4899'],
        ['name' => 'Education', 'icon' => '📚', 'color' => '#06b6d4'],
        ['name' => 'Other', 'icon' => '📦', 'color' => '#6b7280'],
    ];

    public const PAYMENT_SOURCES = [
        ['name' => 'Cash', 'type' => 'cash', 'icon' => '💵', 'color' => '#22c55e', 'is_default' => true],
        ['name' => 'Debit Card', 'type' => 'debit_card', 'icon' => '💳', 'color' => '#3b82f6', 'is_default' => false],
        ['name' => 'Credit Card', 'type' => 'credit_card', 'icon' => '💳', 'color' => '#ef4444', 'is_default' => false],
        ['name' => 'Bank Transfer', 'type' => 'bank_transfer', 'icon' => '🏦', 'color' => '#8b5cf6', 'is_default' => false],
    ];

    public const TYPE_ICONS = ['cash' => '💵', 'debit_card' => '💳', 'credit_card' => '💳', 'bank_transfer' => '🏦', 'other' => '💰'];
    public const TYPE_COLORS = ['cash' => '#22c55e', 'debit_card' => '#3b82f6', 'credit_card' => '#ef4444', 'bank_transfer' => '#8b5cf6', 'other' => '#6b7280'];

    public static function seed(User $user): void
    {
        $user->categories()->createMany(self::CATEGORIES);
        $user->paymentSources()->createMany(self::PAYMENT_SOURCES);
    }

    public static function referralCode(): string
    {
        $chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        do {
            $code = '';
            for ($i = 0; $i < 8; $i++) {
                $code .= $chars[random_int(0, strlen($chars) - 1)];
            }
        } while (User::where('referral_code', $code)->exists());
        return $code;
    }
}
