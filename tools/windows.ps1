param([string]$WebView2="",$SelfTest=$false)
$ErrorActionPreference="Stop"
$root=Split-Path $PSScriptRoot
if(!$WebView2){$WebView2=Join-Path (Split-Path $root) "sdk\WebView2"}
if(!(Test-Path -LiteralPath "$WebView2\lib\net462\Microsoft.Web.WebView2.Core.dll")){
 $sdk=Split-Path $WebView2
 New-Item -ItemType Directory -Path $sdk -Force | Out-Null
 $v="1.0.2903.40"
 Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$v/microsoft.web.webview2.$v.nupkg" -OutFile "$sdk\webview.zip"
 Expand-Archive -LiteralPath "$sdk\webview.zip" -DestinationPath $WebView2 -Force
}
$lib="$WebView2\lib\net462"
$native="$WebView2\runtimes\win-x64\native"
$exe="$root\dist\PomoPlay.exe"
$csc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $csc /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 "/out:$exe" "/win32icon:$root\assets\icon.ico" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "/reference:$lib\Microsoft.Web.WebView2.Core.dll" "/reference:$lib\Microsoft.Web.WebView2.WinForms.dll" "/resource:$lib\Microsoft.Web.WebView2.Core.dll,Microsoft.Web.WebView2.Core.dll" "/resource:$lib\Microsoft.Web.WebView2.WinForms.dll,Microsoft.Web.WebView2.WinForms.dll" "/resource:$native\WebView2Loader.dll,WebView2Loader.dll" "/resource:$root\dist\index.html,index.html" "$root\platform\windows\Program.cs"
if($LASTEXITCODE){throw 'Could not compile Windows app'}
if($SelfTest){
 $p=Start-Process -FilePath $exe -ArgumentList "--self-test" -WindowStyle Hidden -PassThru
 if(!$p.WaitForExit(60000)){throw 'App self-test exceeded 60 seconds'}
 if($p.ExitCode -ne 0){Get-Content "$env:LOCALAPPDATA\PomoPlay\Test\failure.txt" -ErrorAction SilentlyContinue;throw "App test exited with $($p.ExitCode)"}
 Get-Content "$env:LOCALAPPDATA\PomoPlay\Test\self-test.json"
}
