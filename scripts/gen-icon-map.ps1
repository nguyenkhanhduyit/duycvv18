$ProgressPreference='SilentlyContinue'
$t = (Invoke-WebRequest -Uri "https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css" -TimeoutSec 30 -UseBasicParsing).Content

# map: faClass -> tablerClass
$map = [ordered]@{
  'fa-save'='ti-device-floppy'; 'fa-plus'='ti-plus'; 'fa-images'='ti-photo'; 'fa-arrow-left'='ti-arrow-left'
  'fa-undo'='ti-arrow-back-up'; 'fa-share-alt'='ti-share'; 'fa-newspaper'='ti-news'; 'fa-mobile-alt'='ti-device-mobile'
  'fa-phone'='ti-phone'; 'fa-desktop'='ti-device-desktop'; 'fa-info-circle'='ti-info-circle'; 'fa-globe'='ti-world'
  'fa-lock'='ti-lock'; 'fa-shield-halved'='ti-shield'; 'fa-times'='ti-x'; 'fa-image'='ti-photo'
  'fa-key'='ti-key'; 'fa-lock-open'='ti-lock-open'; 'fa-check'='ti-check'; 'fa-chevron-down'='ti-chevron-down'
  'fa-chevron-left'='ti-chevron-left'; 'fa-chevron-right'='ti-chevron-right'; 'fa-angle-double-left'='ti-chevrons-left'
  'fa-angle-double-right'='ti-chevrons-right'; 'fa-sign-out-alt'='ti-logout'; 'fa-envelope'='ti-mail'
  'fa-bell'='ti-bell'; 'fa-calendar'='ti-calendar'; 'fa-bars'='ti-menu-2'; 'fa-search'='ti-search'
  'fa-cog'='ti-settings'; 'fa-comments'='ti-message'; 'fa-crown'='ti-crown'; 'fa-external-link-alt'='ti-external-link'
  'fa-folder-open'='ti-folder'; 'fa-home'='ti-home'; 'fa-briefcase'='ti-briefcase'; 'fa-star'='ti-star'
  'fa-file-alt'='ti-file-text'; 'fa-video'='ti-video'; 'fa-cloud-upload-alt'='ti-upload'; 'fa-film'='ti-movie'
  'fa-photo-video'='ti-photo-video'; 'fa-building'='ti-building'; 'fa-route'='ti-route'; 'fa-window-restore'='ti-window'
  'fa-spinner'='ti-loader-2'; 'fa-exclamation-circle'='ti-alert-circle'; 'fa-trash'='ti-trash'; 'fa-copy'='ti-copy'
  'fa-play-circle'='ti-player-play'; 'fa-laptop-code'='ti-device-laptop'; 'fa-thumbs-up'='ti-thumb-up'
  'fa-chart-bar'='ti-chart-bar'; 'fa-rocket'='ti-rocket'; 'fa-dollar-sign'='ti-currency-dollar'
  'fa-chart-line'='ti-chart-line'; 'fa-headset'='ti-headset'; 'fa-shield-alt'='ti-shield-check'; 'fa-users-cog'='ti-users'
  'fa-facebook'='ti-brand-facebook'; 'fa-eye'='ti-eye'; 'fa-eye-slash'='ti-eye-off'; 'fa-user'='ti-user'
  'fa-list'='ti-list'; 'fa-edit'='ti-edit'; 'fa-download'='ti-download'; 'fa-upload'='ti-upload'
  'fa-lightbulb'='ti-bulb'; 'fa-code'='ti-code'; 'fa-link'='ti-link'; 'fa-map-marker-alt'='ti-map-pin'
  'fa-compress'='ti-arrows-maximize'; 'fa-expand'='ti-arrows-minimize'; 'fa-pencil'='ti-pencil'
  'fa-folder'='ti-folder'; 'fa-file'='ti-file'; 'fa-paperclip'='ti-paperclip'
  'fa-tag'='ti-tag'; 'fa-filter'='ti-filter'; 'fa-refresh'='ti-refresh'; 'fa-power-off'='ti-power'
}

$lines = @()
foreach ($k in $map.Keys) {
  $cls = $map[$k]
  $m = [regex]::Match($t, [regex]::Escape('.' + $cls + ':before') + '\s*\{\s*content:\s*"\\([0-9a-fA-F]+)"')
  if ($m.Success) {
    $lines += ("{0} = {1}  /* \({2}) */" -f $k, $cls, $m.Groups[1].Value)
  } else {
    $lines += ("{0} = {1}  /* MISSING */" -f $k, $cls)
  }
}
$outputDir = Join-Path $PSScriptRoot '../docs/references'
New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
$lines | Set-Content -Path (Join-Path $outputDir 'icons-map.txt') -Encoding utf8
$lines | ForEach-Object { $_ }
"MISSING COUNT: " + ($lines | Where-Object { $_ -match 'MISSING' }).Count