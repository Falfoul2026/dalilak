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

## أصحاب المحلات بدون إيميل (رقم هاتف فقط)
- شغّل مرة واحدة في Supabase ← SQL Editor ملف `supabase/migrations/20261130000011_subscription_phone.sql`.
- في صندوق «💳 الاشتراك» اكتب «هاتف صاحب المحل» (يكفي الإيميل أو الهاتف).
- كل صباح يصلك إيميل على daliladapp@gmail.com فيه قائمة من ينتهي اشتراكهم وليس لديهم إيميل، مع زر واتساب وSMS برسالة جاهزة بلغتهم وأرقامهم.
- بعد الإرسال اضغط «✓ أرسلتها» (في صفحة المحل أو تبويب الاشتراكات)، وإلا تصلك القائمة في اليوم التالي أيضاً.
- الإرسال التلقائي بالـ SMS يحتاج خدمة مدفوعة (مثل Twilio) – غير مفعّل.
