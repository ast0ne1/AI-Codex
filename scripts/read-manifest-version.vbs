' Prints manifest "version" to stdout. Usage: cscript //nologo read-manifest-version.vbs <path-to-manifest.json>
Option Explicit
Dim path, fso, ts, text, re, matches
If WScript.Arguments.Count < 1 Then
  WScript.StdErr.WriteLine "Usage: read-manifest-version.vbs <manifest.json>"
  WScript.Quit 2
End If
path = WScript.Arguments(0)
Set fso = CreateObject("Scripting.FileSystemObject")
If Not fso.FileExists(path) Then
  WScript.StdErr.WriteLine "File not found: " & path
  WScript.Quit 1
End If
Set ts = fso.OpenTextFile(path, 1, False, -2)
text = ts.ReadAll
ts.Close
Set re = New RegExp
re.Pattern = """version""\s*:\s*""([^""]+)"""
re.Global = False
Set matches = re.Execute(text)
If matches.Count = 0 Then
  WScript.StdErr.WriteLine "Could not find ""version"" in manifest"
  WScript.Quit 1
End If
WScript.Echo matches(0).SubMatches(0)
