# Chay tu thu muc goc du an: powershell -ExecutionPolicy Bypass -File .\scripts\organize-project.ps1
# Script chi di chuyen file phu, luu cac file tam vao .local/archive de tranh mat du lieu.
param([switch]$Preview)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

function Move-Safely([string]$relativePath, [string]$destinationRelative) {
    $source = Join-Path $root $relativePath
    if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { return }
    $target = Join-Path $root $destinationRelative
    $targetDir = Split-Path -Parent $target
    if (Test-Path -LiteralPath $target) {
        $name = [IO.Path]::GetFileNameWithoutExtension($target)
        $ext = [IO.Path]::GetExtension($target)
        $target = Join-Path $targetDir ("{0}_{1}{2}" -f $name, (Get-Date -Format 'yyyyMMdd_HHmmss_ffff'), $ext)
    }
    Write-Host ("{0} => {1}" -f $relativePath, ($target.Substring($root.Length).TrimStart('\','/')))
    if (-not $Preview) {
        New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
        Move-Item -LiteralPath $source -Destination $target
    }
}

# Tai lieu va file tham khao: chuyen vao docs.
Move-Safely 'AUDIT_REPORT.md' 'docs/AUDIT_REPORT.md'
Move-Safely 'README_UPGRADE.md' 'docs/README_UPGRADE.md'
Move-Safely 'icons-map.txt' 'docs/references/icons-map.txt'

# Log, debug va ban JSX tam khong thuoc source chinh: sao luu lai, khong xoa.
$patterns = @('.dev-api*.log', '.dev-api*.err', '.vite-dev*.log', '.auditconsole.json', '.tmp_*.jsx', '.tmp*.jsx')
foreach ($pattern in $patterns) {
    $items = @(Get-ChildItem -LiteralPath $root -File -Filter $pattern -ErrorAction SilentlyContinue)
    foreach ($item in $items) {
        $relative = $item.Name
        $category = if ($relative.EndsWith('.jsx')) { 'legacy' } elseif ($relative.EndsWith('.json')) { 'debug' } else { 'logs' }
        Move-Safely $relative (Join-Path '.local/archive' (Join-Path $category $relative))
    }
}

# Thu muc _assets cu chi xoa neu khong chua bat ky file nao.
$obsolete = Join-Path $root '_assets'
if (Test-Path -LiteralPath $obsolete -PathType Container) {
    $files = @(Get-ChildItem -LiteralPath $obsolete -File -Recurse -Force -ErrorAction SilentlyContinue)
    if ($files.Count -eq 0) {
        Write-Host '_assets: empty (safe to delete)'
        if (-not $Preview) { Remove-Item -LiteralPath $obsolete -Recurse -Force }
    } else {
        Write-Host '_assets: contains files; kept to avoid breaking assets.'
    }
}
Write-Host 'Done. .git, node_modules, dist and root config files are intentionally preserved.'
