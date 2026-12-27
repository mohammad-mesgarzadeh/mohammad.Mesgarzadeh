-- Faithful Persian translations for the verified baseline public content.
-- Only existing records are translated; no ids, slugs, URLs, or technical names
-- are changed, and no facts are invented. Safe to run repeatedly.

INSERT IGNORE INTO content_translations (entity_type, entity_id, locale, status, slug, fields_json)
SELECT 'profile', '1', 'fa', 'published', NULL,
       JSON_OBJECT(
         'professionalTitle', 'توسعه‌دهنده فرانت‌اند',
         'shortBio', 'رابط‌های سریع و دقیق با فناوری‌های مدرن وب می‌سازم و طراحی‌ها را به تجربه‌های دیجیتال دقیق و دسترس‌پذیر تبدیل می‌کنم.',
         'biography', 'به‌عنوان توسعه‌دهنده فرانت‌اند، بر پیاده‌سازی دقیق و بهینه رابط کاربری تمرکز دارم. با HTML، CSS و JavaScript تجربه‌های سریع، تعاملی و منطبق با استانداردها ارائه می‌دهم. معماری دقیق، طراحی واکنش‌گرا و دسترس‌پذیری اولویت‌های اصلی من هستند.',
         'location', 'ایران'
       )
FROM site_profile WHERE id = 1;

INSERT IGNORE INTO content_translations (entity_type, entity_id, locale, status, slug, fields_json)
SELECT 'settings', 'identity', 'fa', 'published', NULL,
       JSON_OBJECT(
         'websiteDescription', 'محمد مسگرزاده توسعه‌دهنده فرانت‌اند است و رابط‌های وب سریع، دقیق و دسترس‌پذیر با React، TypeScript و Tailwind CSS می‌سازد. پروژه‌های منتخب، خدمات و راه‌های ارتباطی را ببینید.',
         'footerDescription', 'توسعه‌دهنده فرانت‌اند ساکن ایران که رابط‌های سریع، دقیق و دسترس‌پذیر با فناوری‌های مدرن وب می‌سازد.'
       );
INSERT IGNORE INTO content_translations (entity_type, entity_id, locale, status, slug, fields_json)
SELECT 'settings', 'seo', 'fa', 'published', NULL,
       JSON_OBJECT(
         'defaultTitle', 'محمد مسگرزاده — توسعه‌دهنده فرانت‌اند',
         'defaultDescription', 'محمد مسگرزاده توسعه‌دهنده فرانت‌اند است و رابط‌های وب سریع، دقیق و دسترس‌پذیر با React، TypeScript و Tailwind CSS می‌سازد. پروژه‌های منتخب، خدمات و راه‌های ارتباطی را ببینید.',
         'ogSiteName', 'محمد مسگرزاده'
       );

INSERT IGNORE INTO content_translations (entity_type, entity_id, locale, status, slug, fields_json)
SELECT 'project_category', id, 'fa', 'published', NULL,
       CASE id
         WHEN 'applications' THEN JSON_OBJECT('label', 'اپلیکیشن‌های وب', 'shortLabel', 'اپلیکیشن‌ها')
         WHEN 'websites' THEN JSON_OBJECT('label', 'وب‌سایت‌ها', 'shortLabel', 'وب‌سایت‌ها')
         WHEN 'tools' THEN JSON_OBJECT('label', 'ابزارها', 'shortLabel', 'ابزارها')
         ELSE JSON_OBJECT('label', label, 'shortLabel', short_label)
       END
FROM project_categories;

INSERT IGNORE INTO content_translations (entity_type, entity_id, locale, status, slug, fields_json)
SELECT 'skill_category', id, 'fa', 'published', NULL,
       CASE id
         WHEN 'languages-markup' THEN JSON_OBJECT('title', 'زبان‌ها و نشانه‌گذاری', 'description', 'پایه‌های هر رابط کاربری که می‌سازم.')
         WHEN 'frameworks-styling' THEN JSON_OBJECT('title', 'فریم‌ورک‌ها و استایل‌دهی', 'description', 'ابزارهایی که در پروژه‌های این نمونه‌کار استفاده شده‌اند.')
         WHEN 'workflow' THEN JSON_OBJECT('title', 'گردش کار و تمرین', 'description', 'عادت‌هایی که شیوه تحویل کار را شکل می‌دهند.')
         ELSE JSON_OBJECT('title', title, 'description', description)
       END
FROM skill_categories;

INSERT IGNORE INTO content_translations (entity_type, entity_id, locale, status, slug, fields_json)
SELECT 'service', id, 'fa', 'published', NULL,
       CASE id
         WHEN 'website-development' THEN JSON_OBJECT(
           'title', 'توسعه وب‌سایت',
           'summary', 'وب‌سایت‌های واکنش‌گرا، سریع و دسترس‌پذیر که با کد فرانت‌اند تمیز و معنایی ساخته می‌شوند.',
           'deliverables', JSON_ARRAY('چیدمان‌های واکنش‌گرا برای موبایل، تبلت و دسکتاپ', 'HTML، CSS و جاوااسکریپت مدرن و معنایی', 'کامپوننت‌های دسترس‌پذیر با حالت‌های فوکوس روشن', 'دارایی‌ها و رفتار بارگذاری با توجه به عملکرد')
         )
         WHEN 'web-applications-dashboards' THEN JSON_OBJECT(
           'title', 'اپلیکیشن‌ها و داشبوردهای وب',
           'summary', 'اپلیکیشن‌های فرانت‌اند تعاملی و رابط‌های مدیریتی با ناوبری روشن و نمایش ساختاریافته داده.',
           'deliverables', JSON_ARRAY('چیدمان داشبورد با نوار ناوبری کناری', 'جدول‌های داده، جست‌وجو، فیلتر و صفحه‌بندی', 'جریان‌های رابط مبتنی بر نقش', 'کامپوننت‌های ساختاریافته React و TypeScript')
         )
         WHEN 'ecommerce-interfaces' THEN JSON_OBJECT(
           'title', 'رابط‌های تجارت الکترونیک',
           'summary', 'رابط‌های فروشگاهی متمرکز بر محصول، شامل مرور، سبد خرید، جست‌وجو و فیلتر.',
           'deliverables', JSON_ARRAY('چیدمان مرور و جزئیات محصول', 'جریان‌های مدیریت سبد خرید', 'جست‌وجو و فیلتر دسته‌بندی', 'ناوبری واکنش‌گرا مبتنی بر روتر')
         )
         ELSE JSON_OBJECT('title', title, 'summary', summary)
       END
FROM services;

INSERT IGNORE INTO content_translations (entity_type, entity_id, locale, status, slug, fields_json)
SELECT 'project', CAST(id AS CHAR), 'fa', 'published', slug,
       CASE slug
         WHEN 'vesta-online-fashion-store' THEN JSON_OBJECT('title', 'VESTA — فروشگاه آنلاین مد', 'description', 'پلتفرم مدرن تجارت الکترونیک با مرور محصولات، مدیریت سبد خرید، جست‌وجو، فیلتر و طراحی واکنش‌گرا.', 'features', JSON_ARRAY('مرور محصولات با چیدمان متمرکز فروشگاه', 'جریان مدیریت سبد خرید', 'جست‌وجو و فیلتر دسته‌بندی', 'طراحی واکنش‌گرا در اندازه‌های مختلف صفحه'), 'imageAlt', 'رابط فروشگاه آنلاین مد VESTA با بنر محصول، نوار ناوبری، امتیازها و معرفی محصولات.')
         WHEN 'linkedin-dataset-search-engine' THEN JSON_OBJECT('title', 'موتور جست‌وجوی مجموعه‌داده لینکدین', 'description', 'موتور جست‌وجوی فول‌استک برای پروفایل‌های لینکدین با جست‌وجوی کلیدواژه، فیلتر مهارت و عنوان شغلی، صفحه‌بندی و خط لوله داده PostgreSQL.', 'features', JSON_ARRAY('جست‌وجوی کلیدواژه در مجموعه‌داده پروفایل‌های لینکدین', 'فیلتر مهارت و عنوان شغلی', 'نتایج جست‌وجوی صفحه‌بندی‌شده', 'خط لوله داده PostgreSQL'), 'imageAlt', 'صفحه اصلی موتور جست‌وجوی مجموعه‌داده لینکدین با تیتر، ورودی جست‌وجو و دکمه جست‌وجو.')
         WHEN 'taskflow' THEN JSON_OBJECT('title', 'TaskFlow — پلتفرم مدیریت پروژه', 'description', 'اپلیکیشن فول‌استک مدیریت پروژه با الهام از جیرا، شامل پیگیری مسائل، دسترسی مبتنی بر نقش و بوردهای کانبان با کشیدن و رها کردن.', 'features', JSON_ARRAY('پیگیری مسائل در پروژه‌ها', 'دسترسی مبتنی بر نقش', 'بوردهای کانبان با کشیدن و رها کردن', 'داشبوردهای خلاصه پروژه'), 'imageAlt', 'داشبورد مدیریت پروژه TaskFlow با شمارش مسائل، کارت‌های پروژه و پنل‌های فعالیت تیم.')
         WHEN 'admin-panel' THEN JSON_OBJECT('title', 'پنل مدیریت', 'description', 'داشبورد مدیریت کاملاً واکنش‌گرا با نوار کناری و جدول‌های داده.', 'features', JSON_ARRAY('ناوبری نوار کناری', 'جدول‌های داده واکنش‌گرا', 'کارت‌های خلاصه داشبورد', 'عملکرد در عرض‌های دسکتاپ و موبایل'), 'imageAlt', 'رابط داشبورد مدیریت با نوار کناری تیره، کارت‌های خلاصه، جدول سفارش‌های اخیر و نمودار فروش هفتگی.')
         WHEN 'telecom-pbx-solutions-platform' THEN JSON_OBJECT('title', 'پلتفرم خدمات تلکام و PBX', 'description', 'وب‌سایت حرفه‌ای تلکام و PBX برای معرفی خدمات، آموزش‌ها و پروژه‌ها.', 'features', JSON_ARRAY('چیدمان معرفی خدمات', 'بخش‌های معرفی آموزش و پروژه', 'رابط واکنش‌گرای راست‌به‌چپ فارسی', 'نمایش بخش‌ها با انیمیشن حرکتی'), 'imageAlt', 'وب‌سایت فارسی خدمات تلکام و PBX با تیتر اصلی و شاخص‌های عددی خدمات.')
         WHEN 'ali-asghar-ebrahimi-portfolio' THEN JSON_OBJECT('title', 'نمونه‌کار علی‌اصغر ابراهیمی', 'description', 'وب‌سایت نمونه‌کار واکنش‌گرا برای یک مهندس عمران و مدیر پروژه، شامل سابقه حرفه‌ای، پروژه‌های ساختمانی، مهارت‌های فنی و تخصص مهندسی.', 'features', JSON_ARRAY('ارائه سابقه حرفه‌ای', 'نمایش پروژه‌های ساختمانی', 'بخش‌های مهارت‌های فنی و تخصص مهندسی', 'چیدمان واکنش‌گرای نمونه‌کار'), 'imageAlt', 'صفحه اصلی نمونه‌کار فارسی با زمینه تیره برای یک مهندس عمران با تیتر برجسته و دکمه‌های اقدام.')
         WHEN 'weather-app' THEN JSON_OBJECT('title', 'اپلیکیشن آب‌وهوا', 'description', 'جست‌وجوی آب‌وهوای لحظه‌ای با استفاده از یک API عمومی و به‌روزرسانی پویای رابط کاربری.', 'features', JSON_ARRAY('جست‌وجوی آب‌وهوای لحظه‌ای', 'یکپارچه‌سازی با API عمومی', 'به‌روزرسانی پویای رابط کاربری', 'نمایش شرایط فعلی'), 'imageAlt', 'رابط تیره اپلیکیشن آب‌وهوا با نوار جست‌وجو و کارت پیش‌بینی برای تهران در ۲۵ درجه و آفتابی.')
         WHEN 'morse-translator' THEN JSON_OBJECT('title', 'مترجم کد مورس', 'description', 'تبدیل متن به کد مورس و برعکس همراه با پخش صدا.', 'features', JSON_ARRAY('تبدیل متن به کد مورس', 'تبدیل کد مورس به متن', 'پشتیبانی از پخش صدا', 'رابط تیره با الهام از ماتریکس'), 'imageAlt', 'رابط مترجم کد مورس با زمینه ماتریکسی سبز تیره و کنترل‌های ترجمه.')
         ELSE JSON_OBJECT('title', title, 'description', short_description)
       END
FROM projects;
