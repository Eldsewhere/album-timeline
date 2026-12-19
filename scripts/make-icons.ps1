# Draws the PNG icons (the same design as icon.svg): powershell -File scripts/make-icons.ps1
Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot -Parent

function New-RoundRect([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = 2 * $r
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

function New-Brush([string]$color) {
  New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml($color))
}

# size: pixels; rounded: corners on the background; scale: drawing size relative to icon.svg (1 = the same)
function Save-Icon([string]$name, [int]$size, [bool]$rounded, [float]$scale) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([System.Drawing.Color]::Transparent)
  $u = $size / 64.0
  $bg = New-Brush '#1d1a20'
  if ($rounded) { $g.FillPath($bg, (New-RoundRect 0 0 $size $size (14 * $u))) } else { $g.FillRectangle($bg, 0, 0, $size, $size) }
  # from here on, icon.svg's own coordinates, scaled around the centre
  $g.ScaleTransform($u, $u)
  $g.TranslateTransform(32, 32)
  $g.ScaleTransform($scale, $scale)
  $g.TranslateTransform(-32, -32)
  $g.FillRectangle((New-Brush '#9a8fa3'), 9, 17, 46, 2)
  foreach ($x in 16, 32, 48) { $g.FillEllipse((New-Brush '#d9547f'), $x - 4, 14, 8, 8) }
  $tiles = @(@(10, 27, '#a65a30'), @(26, 27, '#8350ad'), @(42, 27, '#3670bd'), @(26, 42, '#2f9090'), @(42, 42, '#b34455'))
  foreach ($t in $tiles) { $g.FillPath((New-Brush $t[2]), (New-RoundRect $t[0] $t[1] 12 12 2.5)) }
  $bmp.Save((Join-Path $root $name), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}

Save-Icon 'icon-192.png' 192 $true 1.0
Save-Icon 'icon-512.png' 512 $true 1.0
Save-Icon 'icon-maskable-512.png' 512 $false 0.8   # drawing kept inside the maskable safe zone
Save-Icon 'apple-touch-icon.png' 180 $false 1.0    # iOS rounds the corners itself
