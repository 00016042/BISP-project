@echo off
set ANDROID_HOME=C:\Users\user\AppData\Local\Android\Sdk
set ANDROID_SDK_ROOT=C:\Users\user\AppData\Local\Android\Sdk
set PATH=%PATH%;%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\emulator;%ANDROID_HOME%\tools;%ANDROID_HOME%\tools\bin
echo Android SDK: %ANDROID_HOME%
echo.
cd /d "%~dp0frontend"
npx expo start --clear
