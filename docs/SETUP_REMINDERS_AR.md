# إعداد التذكيرات التلقائية والاشتراكات (تم ✓)

## Netlify ← Manage ← Keys and secrets
| المفتاح | القيمة |
|---|---|
| `GMAIL_APP_PASSWORD` | كلمة مرور التطبيق لحساب daliladapp@gmail.com (سري) |
| `SUPABASE_SERVICE_ROLE_KEY` | المفتاح السري من Supabase ← Project Settings ← API Keys ← Secret keys (سري) |
| `REMINDER_REPLY_TO` | الإيميل الذي تصله ردود المحلات |
| `VITE_SITE_URL` | `https://dalilak-mmn4.netlify.app` |

بعد أي تغيير في هذه المفاتيح يجب إعادة النشر حتى تأخذها الدوال (functions).

## Supabase
ملف `supabase/migrations/20261127000010_subscriptions.sql` مُشغّل في SQL Editor.

## تغيير كلمة مرور Gmail (إذا احتجت)
1. myaccount.google.com/apppasswords ← احذف «Dalilak» ← أنشئ واحدة جديدة.
2. Netlify ← Keys and secrets ← `GMAIL_APP_PASSWORD` ← ⋯ ← Edit ← الصق الجديدة.
3. أعد النشر.

## التجربة
`/admin` ← افتح محلاً ← صندوق «💳 الاشتراك» ← احفظ إيميل وتواريخ ← «✉️ أرسل لي تذكيراً تجريبياً».
