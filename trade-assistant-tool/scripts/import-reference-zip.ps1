param(
  [Parameter(Mandatory = $true)]
  [string]$ZipPath,

  [string]$ApiBase = "http://127.0.0.1:8787",

  [string]$ExtractDir = "",

  [int]$DelayMs = 2200
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $ZipPath)) {
  throw "Zip file not found: $ZipPath"
}

if (-not $ExtractDir) {
  $ExtractDir = Join-Path $PSScriptRoot "..\\.import-cache"
}

$resolvedExtractDir = [System.IO.Path]::GetFullPath($ExtractDir)
New-Item -ItemType Directory -Force -Path $resolvedExtractDir | Out-Null

Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.Net.Http

function Get-MediaType([string]$FileName) {
  $extension = [System.IO.Path]::GetExtension($FileName).ToLowerInvariant()
  switch ($extension) {
    ".png" { return "image/png" }
    ".webp" { return "image/webp" }
    default { return "image/jpeg" }
  }
}

function Read-ApiJson([string]$Uri) {
  $response = Invoke-WebRequest -Uri $Uri -UseBasicParsing -TimeoutSec 30
  return $response.Content | ConvertFrom-Json
}

function Invoke-JsonPost([string]$Uri, [object]$Payload) {
  $json = $Payload | ConvertTo-Json -Depth 10
  $response = Invoke-WebRequest -Uri $Uri -Method Post -ContentType "application/json; charset=utf-8" -Body $json -UseBasicParsing -TimeoutSec 180
  return $response.Content | ConvertFrom-Json
}

function Upload-Image([System.Net.Http.HttpClient]$Client, [string]$Uri, [string]$FilePath) {
  $fileName = [System.IO.Path]::GetFileName($FilePath)
  $bytes = [System.IO.File]::ReadAllBytes($FilePath)
  $fileContent = [System.Net.Http.ByteArrayContent]::new($bytes)
  $fileContent.Headers.ContentType = [System.Net.Http.Headers.MediaTypeHeaderValue]::Parse((Get-MediaType $fileName))
  $fileContent.Headers.Add("x-file-name", $fileName)

  try {
    $response = $Client.PostAsync($Uri, $fileContent).GetAwaiter().GetResult()
    $body = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
    if (-not $response.IsSuccessStatusCode) {
      throw "Upload failed: $($response.StatusCode) $body"
    }

    return $body | ConvertFrom-Json
  } finally {
    $fileContent.Dispose()
  }
}

$health = Read-ApiJson "$ApiBase/api/health"
if ($health.status -ne "ok") {
  throw "Local app is not healthy at $ApiBase"
}

$archive = [System.IO.Compression.ZipFile]::OpenRead($ZipPath)
try {
  $csvEntry = $archive.Entries | Where-Object { $_.Name -like "*.csv" } | Select-Object -First 1
  if (-not $csvEntry) {
    throw "CSV manifest not found inside zip."
  }

  $reader = [System.IO.StreamReader]::new($csvEntry.Open(), [System.Text.Encoding]::UTF8, $true)
  try {
    $rows = @()
    while (-not $reader.EndOfStream) {
      $rows += $reader.ReadLine()
    }
  } finally {
    $reader.Dispose()
  }

  $manifest = $rows | ConvertFrom-Csv
  $targets = $manifest | Where-Object { ([string]$_.classified_as) -match '^(10|1)' }
  $entryByName = @{}

  foreach ($entry in $archive.Entries) {
    if (-not [string]::IsNullOrWhiteSpace($entry.Name) -and -not $entryByName.ContainsKey($entry.Name)) {
      $entryByName[$entry.Name] = $entry
    }
  }

  $client = [System.Net.Http.HttpClient]::new()
  $client.Timeout = [TimeSpan]::FromMinutes(3)

  try {
    $success = New-Object System.Collections.Generic.List[object]
    $skipped = New-Object System.Collections.Generic.List[object]
    $failed = New-Object System.Collections.Generic.List[object]
    $total = $targets.Count
    $index = 0

    foreach ($row in $targets) {
      $index += 1
      $filename = [string]$row.filename

      if (-not $entryByName.ContainsKey($filename)) {
        $failed.Add([pscustomobject]@{
          filename = $filename
          reason = "zip entry missing"
        })
        continue
      }

      $entry = $entryByName[$filename]
      $localPath = Join-Path $resolvedExtractDir $filename
      [System.IO.Directory]::CreateDirectory([System.IO.Path]::GetDirectoryName($localPath)) | Out-Null

      try {
        [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $localPath, $true)

        try {
          $upload = Upload-Image -Client $client -Uri "$ApiBase/api/uploads/raw" -FilePath $localPath
          $tags = @("zip-import", [string]$row.classified_as)
          if ([string]$row.method) { $tags += [string]$row.method }
          if ([string]$row.extra) { $tags += "extra:$([string]$row.extra)" }

          $payload = @{
            imageKey = [string]$upload.imageKey
            timeframe = [string]$row.classified_as
            notes = "ZIP import / source=$([System.IO.Path]::GetFileName($ZipPath)) / method=$([string]$row.method) / extra=$([string]$row.extra)"
            tags = $tags
          }

          $created = Invoke-JsonPost -Uri "$ApiBase/api/reference-cases" -Payload $payload
          $success.Add([pscustomobject]@{
            filename = $filename
            referenceCaseId = [string]$created.referenceCaseId
            parseStatus = [string]$created.parseStatus
          })
        } catch {
          $message = $_.Exception.Message
          if ($message -match 'AUTO_SYMBOL_NOT_FOUND') {
            $skipped.Add([pscustomobject]@{
              filename = $filename
              reason = 'symbol not detected'
            })
          } else {
            $failed.Add([pscustomobject]@{
              filename = $filename
              reason = $message
            })
          }
        } finally {
          if (Test-Path -LiteralPath $localPath) {
            Remove-Item -LiteralPath $localPath -Force -ErrorAction SilentlyContinue
          }
        }
      } catch {
        $failed.Add([pscustomobject]@{
          filename = $filename
          reason = $_.Exception.Message
        })
      }

      if (($index % 10) -eq 0 -or $index -eq $total) {
        Write-Host ('Imported {0}/{1} | success={2} skipped={3} failed={4}' -f $index, $total, $success.Count, $skipped.Count, $failed.Count)
      }

      if ($DelayMs -gt 0) {
        Start-Sleep -Milliseconds $DelayMs
      }
    }

    [pscustomobject]@{
      total = $total
      successCount = $success.Count
      skippedCount = $skipped.Count
      failedCount = $failed.Count
      skipped = $skipped
      failed = $failed
      sampleSuccess = $success | Select-Object -First 10
    } | ConvertTo-Json -Depth 6
  } finally {
    $client.Dispose()
  }
} finally {
  $archive.Dispose()
}
