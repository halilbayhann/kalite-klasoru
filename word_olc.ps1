# Klasördeki .docx dosyalarının sayfa sayısını ölçer (istenirse PDF'e de çevirir). Kendi Word'ünü açar, yalnız onu kapatır.
# Not: ExportAsFixedFormat bu bilgisayarda takılıyor; SaveAs2 (17 = PDF) çalışıyor.
param([string]$Klasor, [string]$Cikti, [string]$Pdf = '', [string]$Yalniz = '')
$ErrorActionPreference = 'Stop'
$u = New-Object Text.UTF8Encoding $false
[IO.File]::WriteAllText($Cikti, '', $u)
$sec = @{}; if ($Yalniz) { $Yalniz.Split(',') | ForEach-Object { $sec[$_] = 1 } }
$w = New-Object -ComObject Word.Application
$w.Visible = $false; $w.DisplayAlerts = 0; $w.AutomationSecurity = 3
$n = 0; $h = 0
try {
  foreach ($f in Get-ChildItem -LiteralPath $Klasor -Recurse -Filter *.docx) {
    $kod = $f.BaseName.Split(' ')[0]
    if ($Yalniz -and -not $sec[$kod]) { continue }
    try {
      $d = $w.Documents.Open($f.FullName, $false, $true, $false)
      $s = $d.ComputeStatistics(2)
      $son = $d.Range($d.Content.End - 1, $d.Content.End - 1).Information(6)      # son satırın sayfa üstünden uzaklığı (punto)
      if ($Pdf) { $d.SaveAs2([ref](Join-Path $Pdf ($kod + '.pdf')), [ref]17) }
      $d.Close([ref]0)
      [IO.File]::AppendAllText($Cikti, "$kod`t$s`t$son`n", $u)
    } catch { $h++; [IO.File]::AppendAllText($Cikti, "$kod`tHATA`t$($_.Exception.Message)`n", $u) }
    $n++
  }
} finally { $w.Quit([ref]0); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($w) }
"$n dosya, $h hata"
