@echo off
setlocal EnableExtensions
chcp 65001 >nul

cd /d "%~dp0"

set "APP_PORT=4173"
set "APP_URL=http://localhost:%APP_PORT%"

if /i "%~1"=="--open-when-ready" goto :WaitAndOpen

title دفتر النصوص التفاعلي — الرياضيات

where node >nul 2>nul
if errorlevel 1 (
    echo ================================================================
    echo  خطأ: لم يتم العثور على Node.js في هذا الحاسوب.
    echo  يرجى تثبيت Node.js ^(النسخة المستقرة LTS^) من: https://nodejs.org
    echo  ثم أعد تشغيل هذا الملف بنقرة مزدوجة.
    echo ================================================================
    echo.
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [1/3] جارٍ تثبيت حزم المشروع لأول مرة ^(قد يستغرق ذلك بضع دقائق^)...
    call npm install
    if errorlevel 1 (
        echo.
        echo فشل تثبيت الحزم. تحقق من الاتصال بالإنترنت ثم أعد المحاولة.
        pause
        exit /b 1
    )
)

if not exist "dist\index.html" (
    echo [2/3] جارٍ بناء نسخة الإنتاج المحلية ^(dist^)...
    call npm run build
    if errorlevel 1 (
        echo.
        echo فشل بناء التطبيق. راجع الرسالة أعلاه ثم أعد المحاولة.
        pause
        exit /b 1
    )
)

rem إذا كان التطبيق يعمل مسبقاً على نفس المنفذ 4173، نفتح النافذة مباشرة دون تشغيل خادم ثانٍ
powershell -NoProfile -Command "try { $c = New-Object System.Net.Sockets.TcpClient('localhost', %APP_PORT%); $c.Close(); exit 0 } catch { exit 1 }" >nul 2>nul
if not errorlevel 1 (
    call :OpenAppWindow
    exit /b 0
)

rem انتظار جاهزية الخادم المحلي في الخلفية ثم فتح التطبيق في نافذة مستقلة (App Mode)
start "" /b cmd /c ""%~f0" --open-when-ready"

cls
echo ========================================================================
echo   تطبيق "دفتر النصوص التفاعلي — الرياضيات" يعمل الآن بنجاح
echo ========================================================================
echo.
echo   الرابط المحلي الثابت : %APP_URL%
echo   حفظ المعطيات         : محلي ثابت على المنفذ %APP_PORT% (LocalStorage + IndexedDB)
echo.
echo   تنبيه مهم:
echo   - لا تغلق هذه النافذة أثناء العمل على التطبيق.
echo   - عند الانتهاء، أغلق نافذة التطبيق ثم أغلق هذه النافذة أو اضغط Ctrl+C.
echo ========================================================================
echo.

call npx vite preview --port %APP_PORT% --strictPort
if errorlevel 1 (
    echo.
    echo تعذر تشغيل الخادم المحلي على المنفذ %APP_PORT%. تأكد من عدم استعماله من برنامج آخر.
    pause
    exit /b 1
)
exit /b 0

:WaitAndOpen
powershell -NoProfile -Command "for ($i=0; $i -lt 45; $i++) { try { $c = New-Object System.Net.Sockets.TcpClient('localhost', %APP_PORT%); $c.Close(); exit 0 } catch { Start-Sleep -Milliseconds 300 } }; exit 0" >nul 2>nul
call :OpenAppWindow
exit /b 0

:OpenAppWindow
set "EDGE_BIN="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "EDGE_BIN=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined EDGE_BIN if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "EDGE_BIN=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined EDGE_BIN (
    where msedge >nul 2>nul && set "EDGE_BIN=msedge"
)
if defined EDGE_BIN (
    start "" "%EDGE_BIN%" --app=%APP_URL%
    exit /b 0
)

set "CHROME_BIN="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME_BIN=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_BIN if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME_BIN=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_BIN if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "CHROME_BIN=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_BIN (
    where chrome >nul 2>nul && set "CHROME_BIN=chrome"
)
if defined CHROME_BIN (
    start "" "%CHROME_BIN%" --app=%APP_URL%
    exit /b 0
)

start "" "%APP_URL%"
exit /b 0
