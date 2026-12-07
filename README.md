# Expense Manager — Laravel API + React

A rebuild of the old "Ledger" app (Express + Drizzle) as two clean projects:

- `backend/` — Laravel 13 REST API with Sanctum token auth, roles (`admin`, `user`), feature tests.
- `frontend/` — React 19 + Vite + TypeScript + Tailwind 4. Public website, login/register, user dashboard and admin panel.

## Run it locally

Needs PHP 8.3+, Composer, Node 20+.

```bash
# 1. API (http://localhost:8000)
cd backend
composer install
cp .env.example .env          # SQLite by default; set DB_* for MySQL
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
php artisan serve

# 2. Frontend (http://localhost:5173), in a second terminal
cd frontend
npm install
cp .env.example .env
npm run dev
```

Seeded accounts (change the admin password after first login):

| Role  | Email               | Password      |
|-------|---------------------|---------------|
| Admin | admin@example.com   | ChangeMe123!  |
| User  | demo@example.com    | password123   | (local only, with sample data)

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` before seeding to choose your own admin login.
New sign-ups are always normal users. Make someone an admin from **Admin → Users**.

Run the API tests: `cd backend && php artisan test`

## Production notes

- **Database:** set `DB_CONNECTION=mysql` (or `pgsql`) and the `DB_*` values. No database-specific SQL is used.
- **Email:** password reset emails use Laravel mail. Set `MAIL_MAILER=smtp` and the `MAIL_*` values (locally they go to `storage/logs/laravel.log`).
- **URLs:** set `APP_URL` to the API address and `FRONTEND_URL` to the React site (used for CORS and reset links; comma separate several).
  In `frontend/.env` set `VITE_API_URL` to the API address, then `npm run build` and serve `frontend/dist` as a static site with all paths falling back to `index.html`.
- **Payments:** subscribing activates the plan straight away, as in the old app. Plug a payment gateway into `SubscriptionController@subscribe` before charging real money.

## What's where

| Area | Backend | Frontend |
|------|---------|----------|
| Auth (register, login, logout, forgot/reset password) | `Api/AuthController` | `pages/auth/*` |
| Expenses, income, debts, salary, categories, payment methods | `Api/*Controller` | `pages/app/*` |
| Dashboard totals and charts | `Api/DashboardController` | `pages/app/Dashboard.tsx` |
| Plans, referrals, ad unlocks | `SubscriptionController`, `PlanLimitController`, `Services/PlanLimitService` | `pages/app/Subscription.tsx`, `components/finance.tsx` |
| Admin (stats, users, subscriptions, pricing, referrals, SEO, messages, limits, ads) | `Api/Admin/AdminController` behind the `admin` middleware | `pages/admin/*` |
| Public site (home, pricing, about, contact) | `Api/PublicController` | `pages/public/*` |

Routes: `backend/routes/api.php`. Frontend routes: `frontend/src/App.tsx` (`/app/*` for users, `/admin/*` for admins).

## Fixed from the old app

- Plan limit and ad settings endpoints were open to any logged-in user; all admin endpoints now require the admin role.
- Password reset showed the reset link on screen; it is now emailed.
- Users could attach another user's payment method to an expense; ownership is now checked on every record.
- Referral earnings listed the wrong referred user's name.
- Passwords now need 8+ characters and auth endpoints are rate limited.
