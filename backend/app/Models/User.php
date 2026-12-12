<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    public const ROLE_ADMIN = 'admin';
    public const ROLE_USER = 'user';

    protected $fillable = [
        'name', 'email', 'password', 'role', 'country', 'mobile_number',
        'default_currency', 'referral_code', 'used_referral_code', 'expo_push_token',
        'google_id', 'avatar_url', 'deletion_reason',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'deleted_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function isAdmin(): bool
    {
        return $this->role === self::ROLE_ADMIN;
    }

    public function expenses(): HasMany { return $this->hasMany(Expense::class); }
    public function incomeRecords(): HasMany { return $this->hasMany(IncomeRecord::class); }
    public function debts(): HasMany { return $this->hasMany(Debt::class); }
    public function salaryRecords(): HasMany { return $this->hasMany(SalaryRecord::class); }
    public function categories(): HasMany { return $this->hasMany(Category::class); }
    public function paymentSources(): HasMany { return $this->hasMany(PaymentSource::class); }
    public function subscriptions(): HasMany { return $this->hasMany(UserSubscription::class); }

    /** The subscription that is active right now, if any. Expired ones are marked as such. */
    public function activeSubscription(): ?UserSubscription
    {
        $sub = $this->subscriptions()->where('status', 'active')->latest('id')->first();
        if ($sub && $sub->expires_at->isPast()) {
            $sub->update(['status' => 'expired']);
            return null;
        }
        return $sub;
    }

    public function planType(): string
    {
        return $this->activeSubscription()?->billing_cycle ?? 'free';
    }
}
