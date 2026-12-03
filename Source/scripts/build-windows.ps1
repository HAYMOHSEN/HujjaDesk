param([string]$SdkBin = "${env:ProgramFiles(x86)}\Windows Kits\10\bin\10.0.26100.0\x64")
$ErrorActionPreference = 'Stop'
$makeAppx = Join-Path $SdkBin 'makeappx.exe'
if (!(Test-Path -LiteralPath $makeAppx)) { throw "Missing Windows SDK tool at $makeAppx" }
Push-Location (Join-Path $PSScriptRoot '..')
try {
    npm.cmd ci --no-audit
    if ($LASTEXITCODE) { throw 'Dependency setup failed' }
    npm.cmd test
    if ($LASTEXITCODE) { throw 'Unit tests failed' }
    npm.cmd run fuzz
    if ($LASTEXITCODE) { throw 'Malformed-input tests failed' }
    npm.cmd run dist:dir
    if ($LASTEXITCODE) { throw 'Windows build failed' }
    node scripts/make-msix.js $makeAppx
    if ($LASTEXITCODE) { throw 'MSIX packaging failed' }
    Get-FileHash -Algorithm SHA256 dist/*.msix
} finally {
    Pop-Location
}
