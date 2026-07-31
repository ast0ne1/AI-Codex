@echo off
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0"

where tar >nul 2>&1
if errorlevel 1 (
  echo This script needs tar.exe ^(included with Windows 10 build 17063 and later^).
  exit /b 1
)

set "ROOT=%CD%"
set "MANIFEST=%ROOT%\manifest.json"
if not exist "%MANIFEST%" (
  echo manifest.json not found in "%ROOT%"
  exit /b 1
)

for /f "usebackq delims=" %%V in (`cscript //nologo "%~dp0scripts\read-manifest-version.vbs" "%MANIFEST%"`) do set "VER=%%V"
if not defined VER (
  echo Could not read version from manifest.json
  exit /b 1
)

set "SUFFIX="

set "STAGE=%TEMP%\ai-codex-pack-%RANDOM%"
set "OUTDIR=%ROOT%\releases"
set "OUTZIP=%OUTDIR%\ai-codex-latest-v-!VER!.zip"

mkdir "%OUTDIR%" 2>nul
mkdir "%STAGE%" || exit /b 1
mkdir "%STAGE%\src\config" 2>nul
mkdir "%STAGE%\docs\images" 2>nul

call :copy1 "manifest.json" || goto :fail
call :copy1 "background.js" || goto :fail
call :copy1 "popup.html" || goto :fail
call :copy1 "popup.css" || goto :fail
call :copy1 "popup.js" || goto :fail
call :copy1 "options.html" || goto :fail
call :copy1 "options.css" || goto :fail
call :copy1 "options.js" || goto :fail
call :copy1 "prompt-form.html" || goto :fail
call :copy1 "prompt-form.css" || goto :fail
call :copy1 "prompt-form.js" || goto :fail
call :copy1 "content.bundle.js" || goto :fail
call :copy1 "context-menu-content.js" || goto :fail
call :copy1 "floating-menu.js" || goto :fail
call :copy1 "paste-helpers.js" || goto :fail
call :copy1 "USER_GUIDE.md" || goto :fail

call :copy1 "src\analytics-events.js" || goto :fail
call :copy1 "src\analytics.js" || goto :fail
call :copy1 "src\storage.js" || goto :fail
call :copy1 "src\theme.js" || goto :fail
call :copy1 "src\config\constants.js" || goto :fail
call :copy1 "src\config\default-providers.js" || goto :fail
call :copy1 "src\config\default-skill-providers.js" || goto :fail
call :copy1 "src\dynamic-content-scripts.js" || goto :fail

if not exist "%ROOT%\vendor\xlsx.full.min.js" (
  echo Missing required file: vendor\xlsx.full.min.js
  goto :fail
)
call :copy1 "vendor\xlsx.full.min.js" || goto :fail

if not exist "%ROOT%\icons\" (
  echo Missing folder: icons
  goto :fail
)
robocopy "%ROOT%\icons" "%STAGE%\icons" /E /XD bkp /NFL /NDL /NJH /NJS /NC /NS >nul
if errorlevel 8 goto :fail

if exist "%ROOT%\docs\images\*.png" (
  copy /Y "%ROOT%\docs\images\*.png" "%STAGE%\docs\images\" >nul || goto :fail
) else (
  rmdir "%STAGE%\docs\images" 2>nul
  rmdir "%STAGE%\docs" 2>nul
)

if exist "%OUTZIP%" del /f /q "%OUTZIP%"
pushd "%STAGE%" || goto :fail
tar -a -c -f "%OUTZIP%" *
set "TARERR=!ERRORLEVEL!"
popd
if not "!TARERR!"=="0" (
  echo tar failed with code !TARERR!
  goto :fail
)

rmdir /s /q "%STAGE%" 2>nul
echo Created: %OUTZIP%
echo Tip: run npm run build first so content.bundle.js is current ^(see PACKAGING.md^).
exit /b 0

:fail
if defined STAGE if exist "%STAGE%" rmdir /s /q "%STAGE%" 2>nul
echo.
echo Packaging failed.
exit /b 1

:copy1
set "REL=%~1"
if not exist "%ROOT%\%REL%" (
  echo Missing required file: %REL%
  exit /b 1
)
set "DEST=%STAGE%\%REL%"
call :mkdirp "%DEST%"
copy /Y "%ROOT%\%REL%" "%DEST%" >nul || exit /b 1
exit /b 0

:mkdirp
mkdir "%~dp1" 2>nul
exit /b 0
