Set WshShell = CreateObject("WScript.Shell")
scriptPath = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
adminPath = scriptPath & "\admin-app"
WshShell.CurrentDirectory = adminPath
WshShell.Run "cmd /k ""cd /d """ & adminPath & """ && launch-admin.bat""", 1, False
Set WshShell = Nothing














