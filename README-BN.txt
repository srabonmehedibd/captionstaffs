CAPTION LIFESTYLE LTD. — SUPABASE + NETLIFY STARTER
==================================================

এই ZIP-এ Netlify static frontend starter আছে। Supabase project URL ও anon/public key না বসানো পর্যন্ত এটি Supabase-এ connect করবে না। কোনো service_role key কখনো frontend-এ দেবেন না।

১) CONFIG
---------
config.js খুলুন।
CAPTION_SUPABASE_URL = Supabase Project URL
CAPTION_SUPABASE_ANON_KEY = Supabase anon/public key
Supabase Dashboard > Project Settings > API থেকে নিন।

২) DATABASE EXPECTATIONS
-----------------------
এই frontend আপনার বর্তমান Supabase schema-র public.profiles table ব্যবহার করে:
id, full_name, employee_id, designation, phone, role, is_active, joined_date, created_at
এবং public.staff_phone_allowlist ও handle_new_user() trigger দিয়ে Signup validation হয়।
আপনার trigger অবশ্যই auth.users raw_user_meta_data থেকে phone, full_name, employee_id, designation গ্রহণ করে profile বানাতে হবে।
Signup profile is_active=false হওয়া আবশ্যক।

৩) SIGNUP TRIGGER
-----------------
এই ZIP-এর supabase-signup-trigger.sql-এ signup metadata (full_name, employee_id, designation, phone) profile-এ লেখার function দেওয়া আছে। আপনার বর্তমান trigger function-এর সঙ্গে তুলনা করে তারপরই SQL চালাবেন। এতে profiles-এ employee_id ও designation সংরক্ষণ হবে এবং নতুন account inactive থাকবে। Trigger আগে থেকেই থাকলে নতুন trigger তৈরি করবেন না; existing trigger-ই function call করবে।

৪) SECURITY CHECK — DEPLOY করার আগে
-----------------------------------
- Supabase Auth email confirmation আপনার সিদ্ধান্ত অনুযায়ী configure করুন।
- profiles RLS ON থাকতে হবে।
- Staff নিজের অন্য staff-এর profile পড়তে পারবে না।
- Admin/authorized manager সব staff দেখতে পারবে।
- Admin UPDATE policy ছাড়া Staff is_active/role/basic_salary/can_manage_staff পরিবর্তন করতে পারবে না।
- staff_phone_allowlist admin-only হতে হবে।
- Auth trigger invalid/disabled phone reject করবে।
- Supabase anon key public; service_role key কখনো config.js-এ নয়।

গুরুত্বপূর্ণ: এই starter UI-তে Admin approval button আছে, কিন্তু সেটি আপনার existing RLS admin UPDATE policy-র ওপর নির্ভরশীল। আগে SQL Editor-এ আপনার বর্তমান policies যাচাই করুন। ভুল policy থাকলে deploy করবেন না।

৫) NETLIFY AUTO DEPLOY (GitHub দিয়ে)
-----------------------------------
ZIP extract করুন > GitHub-এ নতুন private repository তৈরি করুন > এই ফাইলগুলো upload/push করুন।
Netlify Dashboard > Add new site > Import an existing project > GitHub repo select করুন।
Build command ফাঁকা রাখুন; Publish directory = .
এরপর GitHub-এ commit/push করলে Netlify স্বয়ংক্রিয় deploy করবে।
ZIP drag-and-drop deploy করলে পরের update auto হবে না।

৬) SCOPE / LIMITATION
--------------------
এই প্রথম frontend package-এ Signup, Login, Admin pending staff list এবং Activate action আছে।
Attendance entry, leave application/approval, OT approval, payroll calculation, bonus, PDF generation এখনো এই UI-তে যুক্ত হয়নি। এগুলো আপনার বর্তমান database schema ও RLS policies যাচাই করে পরবর্তী ধাপে যুক্ত করতে হবে।
এটি এখনো production-ready payroll system নয়; deploy-এর আগে end-to-end test ও RLS security test আবশ্যক।
