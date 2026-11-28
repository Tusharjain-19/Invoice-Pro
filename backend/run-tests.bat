@echo off
setlocal
echo ========================================================
echo   Running InvoicePro Java GST Calculation Test Suite
echo ========================================================

:: Use JDK 17 if available, otherwise default java
set "JAVA_HOME=C:\Program Files\Microsoft\jdk-17.0.20.8-hotspot"
if exist "%JAVA_HOME%\bin\javac.exe" (
    set "PATH=%JAVA_HOME%\bin;%PATH%"
)

if not exist "target\classes" mkdir "target\classes"

echo [1/2] Compiling Java classes...
javac -encoding UTF-8 -d target/classes src/main/java/com/invoicepro/model/GstCalculationResult.java src/main/java/com/invoicepro/service/GstCalculatorService.java src/main/java/com/invoicepro/StandaloneTestRunner.java
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Compilation failed!
    pause
    exit /b %ERRORLEVEL%
)

echo [2/2] Executing Verification Test Suite...
echo.
java -cp target/classes com.invoicepro.StandaloneTestRunner
echo.
pause

