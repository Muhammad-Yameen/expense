<?php

/**
 * Single source of truth for every legal/policy document the web app and the mobile app show
 * under their "Legal & Policies" sections. No admin UI and no database table on purpose — this
 * file is it. Edit the `content` HTML (a restricted subset: h2, h3, p, ul/li, strong, em, a) and
 * bump `version`/`lastUpdated` when the wording changes; `effectiveDate` only changes when the
 * new wording actually takes effect for users (it can lag a quiet typo fix).
 *
 * Served read-only by App\Http\Controllers\Api\PolicyController via GET /api/public/policies and
 * GET /api/public/policies/{slug} — both consumed, unauthenticated, by the web frontend and the
 * React Native app (see PolicyController for the active/displayOrder filtering).
 *
 * Receipt scanning is only truly active once an admin adds an OCR.space API key (OcrSetting,
 * the same check ReceiptScanController uses for /receipts/scan-config). So every passage that
 * describes that data flow is wrapped in {{OCR_ENABLED}}...{{/OCR_ENABLED}} or
 * {{OCR_DISABLED}}...{{/OCR_DISABLED}} — PolicyController::show() strips whichever branch
 * doesn't match the live setting before returning the content, so we never claim the photo is
 * sent to OCR.space when that integration isn't actually configured.
 */

return [

    [
        'id' => 'privacy-policy',
        'title' => 'Privacy Policy',
        'slug' => 'privacy-policy',
        'version' => '1.0',
        'effectiveDate' => '2026-12-18',
        'lastUpdated' => '2026-12-18',
        'isActive' => true,
        'displayOrder' => 1,
        'content' => <<<'HTML'
<p>This Privacy Policy explains what information Cash Track collects, how it is used, and the choices you have.
It only describes what the app actually does — it does not promise features the app does not have.</p>

<h2>Information you provide</h2>
<p>If you create an account, we collect your name, email address and password (stored as a secure hash, never in
plain text). You may also add an optional country, mobile number and default currency. If you sign in with
Google, we read your name, verified email address and profile picture from Google to create or match your
account — we never see or store your Google password.</p>

<h2>Guest Mode</h2>
<p>You can use Cash Track without an account. In Guest Mode, the records you enter are stored only on your
device and are never sent to our servers. We have no visibility into Guest Mode data at all. If you uninstall
the app, clear its storage, or switch devices without creating an account, that data is lost — it cannot be
recovered by us because we never had it.</p>

<h2>Your financial records</h2>
<p>If you're signed in, the expenses, income, debts, salary records, categories and payment sources you enter are
stored on our servers so they are backed up and available across your devices. The mobile app also keeps a
local copy on your device so it keeps working offline, and syncs the two automatically when you have a
connection.</p>

<h2>Receipt photos</h2>
{{OCR_ENABLED}}<p>If you use the receipt-scan feature, the photo is sent directly to our OCR provider, OCR.space, to
read the amount, date and vendor off it. We do not store a copy of the photo on our servers — it passes through
our server only to reach the OCR provider and extract that text, and is not retained afterward.</p>{{/OCR_ENABLED}}
{{OCR_DISABLED}}<p>Receipt scanning is not currently enabled in this app. No receipt photo is sent to us or to any
third party. If this feature is turned on in the future, this policy will be updated first to describe exactly
how it works.</p>{{/OCR_DISABLED}}

<h2>Notifications</h2>
<p>A daily reminder to log your spending, if you turn it on, is scheduled entirely on your device and never
leaves it. If you enable push notifications, your device registers an Expo push token with our servers so we
can deliver notifications to you through Expo's push service.</p>

<h2>Advertising</h2>
<p>On the free plan, the app may show ads served by Google AdMob (banner, native and rewarded ad formats).
Google and its advertising partners may collect device and advertising identifiers and other information under
their own privacy policies to serve and measure these ads; we do not control what Google's SDK collects for
this purpose. Ads can be removed with a paid subscription or temporarily by watching a rewarded ad, where that
option is enabled.</p>

<h2>Subscriptions</h2>
<p>If you request a paid plan, we store your request and, once an administrator activates it, your plan and its
expiry. We do not process card payments ourselves — the app currently points you to contact details to arrange
payment directly, and an administrator then activates the plan.</p>

<h2>Analytics and third parties</h2>
<p>Cash Track does not use a separate analytics or crash-tracking SDK at this time. The only third parties your
data may reach are Google (for Google Sign-In and AdMob, as described above){{OCR_ENABLED}} and OCR.space (for
receipt scanning, as described above){{/OCR_ENABLED}}.</p>

<h2>Data security</h2>
<p>Passwords are stored as salted hashes, not in plain text. Access to your account requires a security token
issued at sign-in. No method of storage or transmission is perfectly secure, and we cannot guarantee absolute
security.</p>

<h2>Data retention and deletion</h2>
<p>You can delete your account at any time from Account Settings. Doing so immediately deactivates it and signs
you out everywhere. See our <strong>Data Retention &amp; Deletion Policy</strong> for exactly what happens to
your records afterward.</p>

<h2>Your rights</h2>
<p>You can view, export (via the in-app backup feature) and delete your data from within the app at any time.
Where local law gives you additional rights over your personal information, you can exercise them by
contacting us through the Contact page on our website.</p>

<h2>Children's privacy</h2>
<p>Cash Track is not directed at children under 13 and we do not knowingly collect personal information from
them. If you believe a child has given us personal information, please contact us so we can remove it.</p>

<h2>International data processing</h2>
<p>Your information may be processed on servers located in a different country than the one you live in,
including by the third-party providers named above (Google, Expo{{OCR_ENABLED}}, OCR.space{{/OCR_ENABLED}}).</p>

<h2>Changes to this policy</h2>
<p>We may update this Privacy Policy from time to time. We will update the "last updated" date above and, where
the change is material, let you know in the app.</p>

<h2>Contact</h2>
<p>Questions about this policy can be sent to us through the Contact page on our website.</p>
HTML,
    ],

    [
        'id' => 'terms-and-conditions',
        'title' => 'Terms and Conditions',
        'slug' => 'terms-and-conditions',
        'version' => '1.0',
        'effectiveDate' => '2026-12-18',
        'lastUpdated' => '2026-12-18',
        'isActive' => true,
        'displayOrder' => 2,
        'content' => <<<'HTML'
<p>These Terms and Conditions ("Terms") govern your access to and use of Cash Track — the mobile application and
website (together, the "Service"). By creating an account, continuing as a guest, or otherwise using the
Service, you agree to these Terms.</p>

<h2>Creating an account, Google Sign-In, and Guest Mode</h2>
<p>You can use Cash Track with an email and password, with Google Sign-In, or without an account at all in
Guest Mode. In Guest Mode your data stays on your device only and is not backed up to our servers — it is lost
if you uninstall the app, clear its storage, or switch devices, unless you register.</p>

<h2>How your data is stored and synced</h2>
<p>The mobile app keeps a local copy of your records on your device so it works offline. If you're signed in,
that local copy is synced with our servers so your data is backed up and available on other devices. Guest Mode
data is never synced.</p>

<h2>Receipt scanning</h2>
{{OCR_ENABLED}}<p>If you use the receipt-scan feature, the photo you choose is sent to our OCR provider to read the
amount, date and vendor off the receipt. We do not keep a copy of the photo on our servers.</p>{{/OCR_ENABLED}}
{{OCR_DISABLED}}<p>Receipt scanning is not currently enabled in this app.</p>{{/OCR_DISABLED}}

<h2>Subscriptions and plan limits</h2>
<p>The free plan has usage limits. Paid plans are currently activated manually after you submit a request and
arrange payment through the contact details we provide; the app itself does not process card payments. You can
also unlock temporary higher limits by watching a rewarded ad, where enabled. An administrator may extend or
cancel a subscription, and the app will reflect your plan's current state.</p>

<h2>Advertising</h2>
<p>The free plan may show ads served through Google AdMob. Ad display is configured by us and can change over
time.</p>

<h2>Acceptable use</h2>
<ul>
<li>Don't use the Service for any unlawful purpose or to misrepresent your identity.</li>
<li>Don't attempt to access another user's account or data without authorization.</li>
<li>Don't interfere with, disrupt or reverse-engineer the Service, or try to circumvent its plan limits.</li>
<li>Don't use the receipt-scan feature to upload content you don't have the right to share.</li>
</ul>

<h2>Your content</h2>
<p>You own the financial records, notes and receipt photos you enter or upload. You grant us the limited right
to store, sync and process that content solely to provide the Service to you.</p>

<h2>Disclaimers</h2>
<p>Cash Track is a tool to help you track your own finances; it does not provide financial, tax or accounting
advice. The Service is provided "as is", and we don't guarantee it will be uninterrupted or
error-free{{OCR_ENABLED}}, or that OCR-extracted receipt data will always be accurate{{/OCR_ENABLED}}.</p>

<h2>Limitation of liability</h2>
<p>To the maximum extent permitted by law, Cash Track and its team are not liable for indirect, incidental or
consequential damages arising from your use of the Service, including loss of data kept only in Guest Mode on a
device you no longer have access to.</p>

<h2>Changes to these Terms</h2>
<p>We may update these Terms from time to time. If we make material changes, we will update the "last updated"
date above and, where appropriate, notify you in the app.</p>

<h2>Children's use</h2>
<p>Cash Track is not directed at children under 13.</p>

<h2>Contact</h2>
<p>Questions about these Terms can be sent to us through the Contact page on our website.</p>
HTML,
    ],

    [
        'id' => 'data-collection-and-usage-policy',
        'title' => 'Data Collection and Usage Policy',
        'slug' => 'data-collection-and-usage-policy',
        'version' => '1.0',
        'effectiveDate' => '2026-12-18',
        'lastUpdated' => '2026-12-18',
        'isActive' => true,
        'displayOrder' => 3,
        'content' => <<<'HTML'
<p>This policy lists, in one place, every category of data Cash Track collects and exactly what it is used
for.</p>

<h2>Account data</h2>
<p><strong>What:</strong> name, email, password hash, optional country/mobile number/default currency, and
(for Google Sign-In) your Google account id, name, email and profile picture.<br>
<strong>Why:</strong> to create and secure your account, let you sign in, and personalize the app (currency,
display name).</p>

<h2>Financial records</h2>
<p><strong>What:</strong> expenses, income, debts, salary records, categories and payment sources you enter.<br>
<strong>Why:</strong> this is the app's core purpose — to store and show you your own financial data, synced
between the local on-device copy and our servers so it survives a reinstall or works across devices.</p>

<h2>Receipt photos</h2>
{{OCR_ENABLED}}<p><strong>What:</strong> a photo you choose to scan.<br>
<strong>Why:</strong> sent directly to our OCR provider, OCR.space, to read an amount, date and vendor off it
and pre-fill an expense for you. Not stored by us afterward.</p>{{/OCR_ENABLED}}
{{OCR_DISABLED}}<p>Receipt scanning is not currently enabled in this app, so no receipt photo is collected.</p>{{/OCR_DISABLED}}

<h2>Push and reminder data</h2>
<p><strong>What:</strong> an Expo push token, if you enable push notifications.<br>
<strong>Why:</strong> to deliver notifications to your device through Expo's push service. A purely local daily
reminder needs no server-side data at all.</p>

<h2>Advertising identifiers</h2>
<p><strong>What:</strong> device/advertising identifiers collected by Google AdMob's SDK, not by us directly,
when ads are shown.<br>
<strong>Why:</strong> to serve and measure ads on the free plan, under Google's own policies.</p>

<h2>Subscription and payment-request data</h2>
<p><strong>What:</strong> the plan you requested and, once activated, your plan and its expiry date.<br>
<strong>Why:</strong> to track which plan you're on and its limits. We do not process or store card details, as
no card payment processor is integrated.</p>

<h2>What we do not collect</h2>
<p>Cash Track does not use a separate analytics or crash-reporting SDK, and does not collect your precise
location.</p>
HTML,
    ],

    [
        'id' => 'data-retention-and-deletion-policy',
        'title' => 'Data Retention and Deletion Policy',
        'slug' => 'data-retention-and-deletion-policy',
        'version' => '1.0',
        'effectiveDate' => '2026-12-18',
        'lastUpdated' => '2026-12-18',
        'isActive' => true,
        'displayOrder' => 4,
        'content' => <<<'HTML'
<p>This policy explains how long Cash Track keeps your data and what happens when you delete it.</p>

<h2>While your account is active</h2>
<p>We keep your account and financial records for as long as your account exists, so the app and its sync/backup
features keep working.</p>

<h2>Guest Mode</h2>
<p>Guest Mode data lives only on your device. We have no copy of it, so there is nothing for us to retain or
delete — uninstalling the app or clearing its storage removes it completely and permanently, on your device
only.</p>

<h2>When you delete your account</h2>
<p>From Account Settings you can delete your account at any time. When you do:</p>
<ul>
<li>You are signed out immediately, on every device, and the account can no longer be used to sign in.</li>
<li>Your account is deactivated right away and your records stop being shown or synced.</li>
<li>Your account and records are kept in a deactivated state in our database — they are not instantly and
irreversibly erased on a fixed schedule — so that a mistaken deletion can be recovered, or so we can meet a
legal obligation, before they are permanently purged.</li>
</ul>
<p>If you would like your data permanently and immediately erased rather than deactivated, contact us through
the Contact page on our website and we will action that request.</p>

<h2>Receipt photos</h2>
{{OCR_ENABLED}}<p>A photo you send for receipt scanning is forwarded to our OCR provider and is not stored on our
servers afterward, so there is nothing of it for us to retain.</p>{{/OCR_ENABLED}}
{{OCR_DISABLED}}<p>Receipt scanning is not currently enabled in this app, so there is no receipt photo for us to
retain.</p>{{/OCR_DISABLED}}

<h2>Push tokens</h2>
<p>Your push token is removed when you turn off push notifications or delete your account.</p>
HTML,
    ],

];
