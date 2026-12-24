@echo off
setlocal EnableExtensions
chcp 65001 >nul
title تحديث وبناء تطبيق دفتر النصوص

cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
    echo خطأ: لم يتم العثور على Node.js في هذا الحاسوب.
    echo يرجى تثبيت Node.js ^(LTS^) من: https://nodejs.org
    pause
    exit /b 1
)

echo ========================================================================
echo   جارٍ تحديث نسخة الإنتاج لتطبيق "دفتر النصوص التفاعلي — الرياضيات"
echo ========================================================================
echo.

if not exist "node_modules" (
    echo [1/3] جارٍ تثبيت حزم المشروع ^(npm install^)...
    call npm install
    if errorlevel 1 (
        echo فشل تثبيت الحزم. تحقق من الاتصال بالإنترنت ثم أعد المحاولة.
        pause
        exit /b 1
    )
)

if exist "dist" (
    echo [2/3] جارٍ حذف مجلد البناء السابق ^(dist^)...
    rmdir /s /q "dist"
    if exist "dist" (
        echo تعذر حذف مجلد dist. تأكد من إغلاق نافذة تشغيل التطبيق أولاً ثم أعد المحاولة.
        pause
        exit /b 1
    )
)

echo [3/3] جارٍ إعادة بناء التطبيق ^(npm run build^)...
call npm run build
if errorlevel 1 (
    echo.
    echo فشل بناء النسخة الجديدة. راجع رسالة الخطأ أعلاه.
    pause
    exit /b 1
)

echo.
echo ========================================================================
echo   تم تحديث وبناء التطبيق بنجاح!
echo   يمكنك الآن تشغيله مباشرة عبر النقر المزدوج على run-cahier.bat
echo   ^(جميع معطياتك المحفوظة في المتصفح تبقى سليمة دون أي تأثير^)
echo ========================================================================
echo.
pause
exit /b 0
