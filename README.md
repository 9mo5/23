# ScriptHub

## التشغيل
1. ثبت Node.js 18 أو أحدث.
2. افتح الطرفية داخل المجلد.
3. شغّل:
   npm start
4. افتح:
   http://localhost:3000

كلمة المرور الافتراضية: `829`

## تغيير الباس
على Windows:
`set ADMIN_PASSWORD=باسك`
ثم:
`npm start`

على Linux:
`ADMIN_PASSWORD=باسك npm start`

## ملاحظة الاستضافة
الـ RAW الحقيقي يعمل عبر:
`https://YOUR-DOMAIN/raw/FILE_ID`

البيانات تُحفظ في `data/scripts.json`. تأكد أن الاستضافة تسمح بالكتابة على القرص، أو استخدم قاعدة بيانات إذا كانت الاستضافة لا توفر تخزيناً دائماً.
