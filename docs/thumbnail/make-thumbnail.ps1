# 블로그 카드(썸네일) 생성 - 1080x1080
# 파워셸 5.1 + System.Drawing. 문구는 texts.json(UTF-8)에서 읽는다.
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$texts = Get-Content -LiteralPath (Join-Path $root "texts.json") -Encoding UTF8 -Raw | ConvertFrom-Json
$outFile = Join-Path $root "thumbnail.png"

$W = 1080
$H = 1080
$bgColor = [System.Drawing.ColorTranslator]::FromHtml("#F7F3EA")
$mainColor = [System.Drawing.ColorTranslator]::FromHtml("#1F5F4A")
$accentColor = [System.Drawing.ColorTranslator]::FromHtml("#E2643F")

$bmp = New-Object System.Drawing.Bitmap($W, $H)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
$g.Clear($bgColor)

$margin = 92
$contentW = $W - ($margin * 2)

function New-Font([int]$px, $style) {
  return New-Object System.Drawing.Font("Malgun Gothic", $px, $style, [System.Drawing.GraphicsUnit]::Pixel)
}

function Fit-Font([string]$text, [int]$startPx, [int]$width) {
  $px = $startPx
  while ($px -gt 20) {
    $f = New-Font $px ([System.Drawing.FontStyle]::Bold)
    $size = $g.MeasureString($text, $f)
    if ($size.Width -le $width) { return @{ Font = $f; Width = $size.Width; Height = $size.Height } }
    $f.Dispose()
    $px -= 2
  }
  throw "text does not fit: $text"
}

$brushMain = New-Object System.Drawing.SolidBrush($mainColor)
$brushAccent = New-Object System.Drawing.SolidBrush($accentColor)

# 상단 포인트 바
$g.FillRectangle($brushAccent, $margin, $margin, 84, 12)

# 키커 (영문 라벨)
$kickerFont = New-Font 28 ([System.Drawing.FontStyle]::Bold)
$g.DrawString($texts.kicker, $kickerFont, $brushMain, $margin, ($margin + 34))

# 제목 (한글, 자동 축소)
$y = 318
$titlePx = 100
$maxTitleWidth = $contentW
foreach ($line in $texts.title) {
  $fit = Fit-Font $line $titlePx $maxTitleWidth
  $g.DrawString($line, $fit.Font, $brushMain, $margin, $y)
  $y += 124
  $fit.Font.Dispose()
}

# 부제 (포인트 색)
$y += 34
$subFont = New-Font 44 ([System.Drawing.FontStyle]::Bold)
$g.DrawString($texts.subtitle, $subFont, $brushAccent, $margin, $y)

# 하단 기술 태그 (둥근 테두리)
$pillFont = New-Font 26 ([System.Drawing.FontStyle]::Bold)
$pillPen = New-Object System.Drawing.Pen($mainColor, 2)
$px = $margin
$py = 892
foreach ($label in $texts.pills) {
  $measured = $g.MeasureString($label, $pillFont)
  $pw = [int]$measured.Width + 52
  $ph = 58
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $r = 29
  $path.AddArc($px, $py, $r * 2, $r * 2, 180, 90)
  $path.AddArc(($px + $pw - $r * 2), $py, $r * 2, $r * 2, 270, 90)
  $path.AddArc(($px + $pw - $r * 2), ($py + $ph - $r * 2), $r * 2, $r * 2, 0, 90)
  $path.AddArc($px, ($py + $ph - $r * 2), $r * 2, $r * 2, 90, 90)
  $path.CloseFigure()
  $g.DrawPath($pillPen, $path)
  $g.DrawString($label, $pillFont, $brushMain, ($px + 26), ($py + 12))
  $px += $pw + 16
  $path.Dispose()
}

# 하단 우측 라벨
$footerFont = New-Font 24 ([System.Drawing.FontStyle]::Regular)
$footerSize = $g.MeasureString($texts.footer, $footerFont)
$g.DrawString($texts.footer, $footerFont, $brushMain, ($W - $margin - $footerSize.Width), 906)

# 하단 라인
$linePen = New-Object System.Drawing.Pen($mainColor, 2)
$g.DrawLine($linePen, $margin, 1010, ($W - $margin), 1010)

$bmp.Save($outFile, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose()
$bmp.Dispose()
Write-Output "saved: $outFile"

