@echo off
setlocal
cd /d "%~dp0"

set "OUT=dist"
set "ZIP=ai-codex.zip"

echo Building content.bundle.js...
call npm run build
if errorlevel 1 (
  echo Build failed.
  exit /b 1
)

echo.
echo Cleaning %OUT%...
if exist "%OUT%" rmdir /s /q "%OUT%"
mkdir "%OUT%"

echo Copying extension files...

copy /y "manifest.json" "%OUT%\"
copy /y "background.js" "%OUT%\"
copy /y "popup.html" "%OUT%\"
copy /y "popup.css" "%OUT%\"
copy /y "popup.js" "%OUT%\"
copy /y "options.html" "%OUT%\"
copy /y "options.css" "%OUT%\"
copy /y "options.js" "%OUT%\"
copy /y "prompt-form.html" "%OUT%\"
copy /y "prompt-form.css" "%OUT%\"
copy /y "prompt-form.js" "%OUT%\"
copy /y "content.bundle.js" "%OUT%\"
copy /y "context-menu-content.js" "%OUT%\"
copy /y "floating-menu.js" "%OUT%\"
copy /y "USER_GUIDE.md" "%OUT%\"
copy /y "paste-helpers.js" "%OUT%\"
if not exist "vendor\xlsx.full.min.js" (
  echo Missing required file: vendor\xlsx.full.min.js
  exit /b 1
)
mkdir "%OUT%\vendor" 2>nul
copy /y "vendor\xlsx.full.min.js" "%OUT%\vendor\"
xcopy "docs\images" "%OUT%\docs\images\" /E /I /Y /Q >nul

robocopy "icons" "%OUT%\icons" /E /XD bkp /NFL /NDL /NJH /NJS /NC /NS >nul
if errorlevel 8 (
  echo Failed to copy icons.
  exit /b 1
)
xcopy "src" "%OUT%\src\" /E /I /Y /Q >nul

echo.
echo Package folder: %OUT%\
echo.

echo Creating %ZIP%...
tar -a -c -f "%ZIP%" -C "%OUT%" .
if errorlevel 1 (
  echo Zip creation failed. Use "%OUT%" folder and zip it manually if needed.
) else (
  echo Done. Load unpacked from "%OUT%" or submit "%ZIP%" to the Chrome Web Store.
)

endlocal
