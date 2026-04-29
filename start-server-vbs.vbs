Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
WshShell.Run "cmd /k ""cd /d """ & WshShell.CurrentDirectory & """ && launch-server.bat""", 1, False
Set WshShell = Nothing














