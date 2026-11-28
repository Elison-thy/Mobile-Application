Add-Type -AssemblyName System.Drawing

$size = 1024
$bitmap = New-Object System.Drawing.Bitmap($size, $size)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$graphics.Clear([System.Drawing.Color]::FromArgb(12, 23, 43))

$glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$glowPath.AddEllipse(142, 142, 740, 740)
$glow = New-Object System.Drawing.Drawing2D.PathGradientBrush($glowPath)
$glow.CenterPoint = New-Object System.Drawing.PointF(512, 490)
$glow.CenterColor = [System.Drawing.Color]::FromArgb(65, 25, 132, 210)
$glow.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 12, 23, 43))
$graphics.FillEllipse($glow, 142, 142, 740, 740)
$glow.Dispose()
$glowPath.Dispose()

$ringBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
  (New-Object System.Drawing.Rectangle(150, 150, 724, 724)),
  [System.Drawing.Color]::FromArgb(255, 89, 235, 255),
  [System.Drawing.Color]::FromArgb(255, 224, 49, 226),
  45
)
$ringPen = New-Object System.Drawing.Pen($ringBrush, 24)
$ringPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$ringPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$graphics.DrawArc($ringPen, 166, 166, 692, 692, 120, 300)

$lineBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
  (New-Object System.Drawing.Rectangle(180, 190, 660, 650)),
  [System.Drawing.Color]::FromArgb(255, 89, 235, 255),
  [System.Drawing.Color]::FromArgb(255, 224, 49, 226),
  45
)
$linePen = New-Object System.Drawing.Pen($lineBrush, 17)
$linePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$linePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$thinPen = New-Object System.Drawing.Pen($lineBrush, 11)
$thinPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$thinPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round

$routes = @(
  [float[]]@(512, 438, 512, 380, 512, 330, 512, 304),
  [float[]]@(438, 480, 365, 480, 325, 480, 299, 480),
  [float[]]@(586, 480, 657, 480, 699, 480, 725, 480),
  [float[]]@(512, 586, 512, 646, 512, 690, 512, 717),
  [float[]]@(458, 455, 414, 414, 383, 381, 362, 360),
  [float[]]@(566, 455, 610, 414, 641, 381, 662, 360),
  [float[]]@(458, 535, 414, 576, 383, 609, 362, 630),
  [float[]]@(566, 535, 610, 576, 641, 609, 662, 630)
)
foreach ($route in $routes) {
  $graphics.DrawBezier($linePen, $route[0], $route[1], $route[2], $route[3], $route[4], $route[5], $route[6], $route[7])
}

$graphics.DrawEllipse($ringPen, 426, 394, 172, 172)
$graphics.DrawEllipse($thinPen, 466, 434, 92, 92)
$nodes = @(
  @(512, 275, 29), @(274, 480, 25), @(750, 480, 25), @(512, 746, 29),
  @(346, 344, 22), @(678, 344, 22), @(346, 646, 22), @(678, 646, 22)
)
foreach ($node in $nodes) {
  $graphics.DrawEllipse($ringPen, $node[0] - $node[2], $node[1] - $node[2], $node[2] * 2, $node[2] * 2)
}

$graphics.DrawLine($thinPen, 512, 205, 512, 230)
$graphics.DrawLine($thinPen, 470, 218, 483, 238)
$graphics.DrawLine($thinPen, 554, 218, 541, 238)
$graphics.DrawEllipse($ringPen, 497, 244, 30, 42)

$output = Join-Path $PSScriptRoot '..\assets\images\eventhub-app-icon.png'
$bitmap.Save([System.IO.Path]::GetFullPath($output), [System.Drawing.Imaging.ImageFormat]::Png)
$thinPen.Dispose()
$linePen.Dispose()
$lineBrush.Dispose()
$ringPen.Dispose()
$ringBrush.Dispose()
$graphics.Dispose()
$bitmap.Dispose()