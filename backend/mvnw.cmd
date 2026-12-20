@REM Apache Maven Wrapper startup batch script
@echo off
setlocal

set "MAVEN_PROJECTBASEDIR=%~dp0."
set "WRAPPER_JAR=%~dp0.mvn\wrapper\maven-wrapper.jar"
set WRAPPER_LAUNCHER=org.apache.maven.wrapper.MavenWrapperMain

if "%JAVA_HOME%"=="" (
  set JAVACMD=java
) else (
  set "JAVACMD=%JAVA_HOME%\bin\java.exe"
)

"%JAVACMD%" %MAVEN_OPTS% "-Dmaven.multiModuleProjectDirectory=%MAVEN_PROJECTBASEDIR%" -classpath "%WRAPPER_JAR%" %WRAPPER_LAUNCHER% %*
endlocal
