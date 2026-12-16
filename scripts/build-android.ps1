# Build de production Android (AAB) sur EAS, puis telechargement dans builds/.
# Usage :  powershell -ExecutionPolicy Bypass -File scripts\build-android.ps1
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$env:EAS_NO_VCS = '1'   # pas de Git sur ce PC : les fichiers envoyes sont filtres par .easignore

node scripts/build-game.mjs
# --non-interactive : aucune question ; au premier build, EAS cree lui-meme la cle de signature.
eas.cmd build --platform android --profile production --non-interactive
if ($LASTEXITCODE -ne 0) { throw "Le build EAS a echoue." }

# Dernier build termine (la sortie JSON peut etre precedee d'un avis de mise a jour d'eas-cli).
$brut = (eas.cmd build:list --platform android --status finished --limit 1 --json --non-interactive) -join "`n"
$liste = $brut.Substring($brut.IndexOf('[')) | ConvertFrom-Json
$build = $liste[0]
$nom = "CoachPionovitch-v$($build.appVersion)-$($build.appBuildVersion).aab"
New-Item -ItemType Directory -Force builds | Out-Null
Invoke-WebRequest $build.artifacts.buildUrl -OutFile (Join-Path 'builds' $nom)
Write-Output "AAB pret : builds\$nom"


