# Sincroniza docs/wiki/*.md com o wiki do GitHub (repositório <repo>.wiki.git).
#
# Pré-requisito único (uma vez): no GitHub, abra a aba Wiki do repositório e clique
# em "Create the first page". Sem essa primeira página, o GitHub não cria o repositório do wiki.
#
# Uso:  powershell -ExecutionPolicy Bypass -File tools\sincronizar-wiki.ps1

$ErrorActionPreference = 'Stop'
$wikiUrl = 'https://github.com/svcguilherme/protheus-release-helper.wiki.git'
$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root 'docs\wiki'
$target = Join-Path $env:TEMP 'protheus-release-helper-wiki'

if (Test-Path $target) { Remove-Item -Recurse -Force $target }

cmd /c "git clone --quiet $wikiUrl `"$target`" >nul 2>&1"
if ($LASTEXITCODE -ne 0) {
    Write-Host 'O wiki ainda não existe no GitHub.' -ForegroundColor Yellow
    Write-Host 'Abra https://github.com/svcguilherme/protheus-release-helper/wiki e clique em "Create the first page".'
    Write-Host 'Depois rode este script de novo.'
    exit 1
}

Get-ChildItem -Path $source -Filter '*.md' | ForEach-Object {
    Copy-Item $_.FullName (Join-Path $target $_.Name) -Force
}

Push-Location $target
try {
    git add -A
    git diff --cached --quiet
    if ($LASTEXITCODE -eq 0) {
        Write-Host 'Wiki já está igual à documentação. Nada a enviar.' -ForegroundColor Green
        exit 0
    }
    git commit -q -m 'docs: sincroniza wiki com docs/wiki'
    git push -q origin HEAD
    Write-Host 'Wiki atualizado.' -ForegroundColor Green
} finally {
    Pop-Location
}
