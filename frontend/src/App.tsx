import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import {
  ArrowLeftRight, BarChart3, Briefcase, Crown, CreditCard, Gift, Inbox, KeyRound, LayoutDashboard, Layers, Megaphone, Phone, Receipt, ScanLine, Search, Share2, SlidersHorizontal, Star, Tags, TrendingUp, User, Users, Wallet,
} from 'lucide-react'
import { GuestOnly, RequireAuth } from './auth/guards'
import DashboardLayout, { type NavItem } from './layouts/DashboardLayout'
import PublicLayout from './layouts/PublicLayout'
import { Loading } from './components/ui'
import { SalaryInfo } from './components/SalaryInfo'
import { FEATURES } from './lib/features'
import Home from './pages/public/Home'
import NotFound from './pages/NotFound'

const Pricing = lazy(() => import('./pages/public/Pricing'))
const About = lazy(() => import('./pages/public/About'))
const Contact = lazy(() => import('./pages/public/Contact'))
const Policy = lazy(() => import('./pages/public/Policy'))
const Login = lazy(() => import('./pages/auth/Login'))
const Register = lazy(() => import('./pages/auth/Register'))
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'))

const Dashboard = lazy(() => import('./pages/app/Dashboard'))
const Expenses = lazy(() => import('./pages/app/Expenses'))
const Income = lazy(() => import('./pages/app/Income'))
const Debts = lazy(() => import('./pages/app/Debts'))
const Salary = lazy(() => import('./pages/app/Salary'))
const Categories = lazy(() => import('./pages/app/Categories'))
const PaymentSources = lazy(() => import('./pages/app/PaymentSources'))
const Profile = lazy(() => import('./pages/app/Profile'))
const Subscription = lazy(() => import('./pages/app/Subscription'))

const Overview = lazy(() => import('./pages/admin/Overview'))
const UsersAdmin = lazy(() => import('./pages/admin/UsersAdmin'))
const SubscriptionsAdmin = lazy(() => import('./pages/admin/SubscriptionsAdmin'))
const PricingAdmin = lazy(() => import('./pages/admin/PricingAdmin'))
const ReferralsAdmin = lazy(() => import('./pages/admin/ReferralsAdmin'))
const SeoAdmin = lazy(() => import('./pages/admin/SeoAdmin'))
const ContactsAdmin = lazy(() => import('./pages/admin/ContactsAdmin'))
const RatingsAdmin = lazy(() => import('./pages/admin/RatingsAdmin'))
const PlanLimitsAdmin = lazy(() => import('./pages/admin/PlanLimitsAdmin'))
const AdsAdmin = lazy(() => import('./pages/admin/AdsAdmin'))
const ScanAdmin = lazy(() => import('./pages/admin/ScanAdmin'))
const GoogleAuthAdmin = lazy(() => import('./pages/admin/GoogleAuthAdmin'))
const AppLinksAdmin = lazy(() => import('./pages/admin/AppLinksAdmin'))
const SubscriptionPlansAdmin = lazy(() => import('./pages/admin/SubscriptionPlansAdmin'))
const SubscriptionRequestsAdmin = lazy(() => import('./pages/admin/SubscriptionRequestsAdmin'))
const PaymentContactAdmin = lazy(() => import('./pages/admin/PaymentContactAdmin'))

const userNav: NavItem[] = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/expenses', label: 'Expenses', icon: Receipt },
  { to: '/app/income', label: 'Income', icon: TrendingUp },
  { to: '/app/debts', label: 'Debts', icon: ArrowLeftRight },
  ...(FEATURES.salary ? [{ to: '/app/salary', label: 'Salary', icon: Briefcase, info: <SalaryInfo size="sm" /> }] : []),
  { to: '/app/categories', label: 'Categories', icon: Tags },
  { to: '/app/payment-sources', label: 'Payment methods', icon: CreditCard },
  { to: '/app/subscription', label: 'Subscription', icon: Crown },
  { to: '/app/profile', label: 'Profile', icon: User },
]

const userBottomNav: NavItem[] = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/expenses', label: 'Expense', icon: Receipt },
  { to: '/app/income', label: 'Income', icon: TrendingUp },
  { to: '/app/profile', label: 'Profile', icon: User },
]

const adminNav: NavItem[] = [
  { to: '/admin', label: 'Overview', icon: BarChart3, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/subscriptions', label: 'Subscriptions', icon: Crown },
  { to: '/admin/subscription-plans', label: 'Subscription plans', icon: Layers },
  { to: '/admin/subscription-requests', label: 'Subscription requests', icon: Inbox },
  { to: '/admin/payment-contact', label: 'Payment contact', icon: Phone },
  { to: '/admin/pricing', label: 'Pricing', icon: Wallet },
  { to: '/admin/referrals', label: 'Referrals', icon: Gift },
  { to: '/admin/contacts', label: 'Messages', icon: Inbox },
  { to: '/admin/ratings', label: 'App ratings', icon: Star },
  { to: '/admin/seo', label: 'SEO', icon: Search },
  { to: '/admin/plan-limits', label: 'Plan limits', icon: SlidersHorizontal },
  { to: '/admin/ads', label: 'Ads', icon: Megaphone },
  { to: '/admin/scan', label: 'Receipt scan', icon: ScanLine },
  { to: '/admin/google-auth', label: 'Google login', icon: KeyRound },
  { to: '/admin/app-links', label: 'App links', icon: Share2 },
]

const adminBottomNav: NavItem[] = [
  { to: '/admin', label: 'Overview', icon: BarChart3, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/subscriptions', label: 'Subscriptions', icon: Crown },
  { to: '/admin/contacts', label: 'Messages', icon: Inbox },
]

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<Home />} />
            <Route path="pricing" element={<Pricing />} />
            <Route path="about" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="legal/:slug" element={<Policy />} />
          </Route>

          <Route element={<GuestOnly />}>
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
          </Route>
          <Route path="reset-password" element={<ResetPassword />} />

          <Route path="app" element={<RequireAuth role="user" />}>
            <Route element={<DashboardLayout nav={userNav} area="user" bottomNav={userBottomNav} />}>
              <Route index element={<Dashboard />} />
              <Route path="expenses" element={<Expenses />} />
              <Route path="income" element={<Income />} />
              <Route path="debts" element={<Debts />} />
              {FEATURES.salary && <Route path="salary" element={<Salary />} />}
              <Route path="categories" element={<Categories />} />
              <Route path="payment-sources" element={<PaymentSources />} />
              <Route path="subscription" element={<Subscription />} />
              <Route path="profile" element={<Profile />} />
            </Route>
          </Route>

          <Route path="admin" element={<RequireAuth role="admin" />}>
            <Route element={<DashboardLayout nav={adminNav} area="admin" bottomNav={adminBottomNav} />}>
              <Route index element={<Overview />} />
              <Route path="users" element={<UsersAdmin />} />
              <Route path="subscriptions" element={<SubscriptionsAdmin />} />
              <Route path="subscription-plans" element={<SubscriptionPlansAdmin />} />
              <Route path="subscription-requests" element={<SubscriptionRequestsAdmin />} />
              <Route path="payment-contact" element={<PaymentContactAdmin />} />
              <Route path="pricing" element={<PricingAdmin />} />
              <Route path="referrals" element={<ReferralsAdmin />} />
              <Route path="contacts" element={<ContactsAdmin />} />
              <Route path="ratings" element={<RatingsAdmin />} />
              <Route path="seo" element={<SeoAdmin />} />
              <Route path="plan-limits" element={<PlanLimitsAdmin />} />
              <Route path="ads" element={<AdsAdmin />} />
              <Route path="scan" element={<ScanAdmin />} />
              <Route path="google-auth" element={<GoogleAuthAdmin />} />
              <Route path="app-links" element={<AppLinksAdmin />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
