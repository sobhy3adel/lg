import zlib from 'node:zlib';

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export interface ZipEntryInput {
  name: string;
  data: Buffer;
}

export function buildZipBuffer(entries: ZipEntryInput[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const uncompressed = entry.data;
    const compressed = zlib.deflateRawSync(uncompressed, { level: 6 });
    const checksum = crc32(uncompressed);

    // Local File Header (30 bytes + filename)
    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4); // Version needed: 2.0
    lfh.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    lfh.writeUInt16LE(8, 8); // Compression method: 8 = DEFLATE
    lfh.writeUInt16LE(dosTime, 10);
    lfh.writeUInt16LE(dosDate, 12);
    lfh.writeUInt32LE(checksum, 14);
    lfh.writeUInt32LE(compressed.length, 18);
    lfh.writeUInt32LE(uncompressed.length, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    lfh.writeUInt16LE(0, 28);

    localParts.push(lfh, nameBuf, compressed);

    // Central Directory Header (46 bytes + filename)
    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4); // Version made by
    cdh.writeUInt16LE(20, 6); // Version needed
    cdh.writeUInt16LE(0x0800, 8); // UTF-8 flag
    cdh.writeUInt16LE(8, 10); // DEFLATE
    cdh.writeUInt16LE(dosTime, 12);
    cdh.writeUInt16LE(dosDate, 14);
    cdh.writeUInt32LE(checksum, 16);
    cdh.writeUInt32LE(compressed.length, 20);
    cdh.writeUInt32LE(uncompressed.length, 24);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt16LE(0, 30);
    cdh.writeUInt16LE(0, 32);
    cdh.writeUInt16LE(0, 34);
    cdh.writeUInt16LE(0, 36);
    cdh.writeUInt32LE(0, 38);
    cdh.writeUInt32LE(offset, 42);

    centralParts.push(cdh, nameBuf);
    offset += lfh.length + nameBuf.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

export function buildWindowsOfflineLauncherScript(htmlFilename: string): string {
  const psScript = `
$ErrorActionPreference = 'Stop'
$dir = [Environment]::GetEnvironmentVariable('PPT_APP_DIR', 'Process')
if (-not $dir) { $dir = (Get-Location).Path }
$dir = $dir.TrimEnd('\\')

$defaultHtml = [Environment]::GetEnvironmentVariable('PPT_HTML_FILE', 'Process')
$htmlFile = $null
if ($defaultHtml -and (Test-Path -LiteralPath (Join-Path $dir $defaultHtml))) {
  $htmlFile = Join-Path $dir $defaultHtml
} else {
  $preferred = Get-ChildItem -LiteralPath $dir -Filter '*Offline*.html' -File | Select-Object -First 1
  if ($preferred) {
    $htmlFile = $preferred.FullName
  } else {
    $found = Get-ChildItem -LiteralPath $dir -Filter '*.html' -File | Select-Object -First 1
    if ($found) { $htmlFile = $found.FullName }
  }
}

if (-not $htmlFile) {
  Write-Host '[ERROR] Offline HTML file not found in this folder.' -ForegroundColor Red
  Write-Host ('Folder: ' + $dir) -ForegroundColor Yellow
  Write-Host 'Make sure you extracted the ZIP folder before running START_OFFLINE.bat.' -ForegroundColor Yellow
  Read-Host 'Press Enter to exit'
  exit 1
}

$htmlName = [System.IO.Path]::GetFileName($htmlFile)
$escapedName = [Uri]::EscapeDataString($htmlName)
$utf8 = New-Object System.Text.UTF8Encoding($false)

function Escape-JsonStr([string]$s) {
  if ($null -eq $s) { return '' }
  return $s.Replace('\\', '\\\\').Replace('"', '\\"').Replace("\r", '').Replace("\n", '')
}

function Safe-BackupFileName([string]$raw) {
  $safe = ($raw -replace '[^a-zA-Z0-9_-]', '_')
  if ([string]::IsNullOrWhiteSpace($safe)) { $safe = 'teacher' }
  return ('ClassArena_' + $safe + '_Backup.json')
}

function Read-BackupJson([string]$fname) {
  $backupPath = Join-Path $dir $fname
  if (Test-Path -LiteralPath $backupPath) {
    try {
      $text = [System.IO.File]::ReadAllText($backupPath, $utf8).Trim().TrimStart([char]0xFEFF)
      if (-not [string]::IsNullOrWhiteSpace($text)) {
        $null = ConvertFrom-Json $text
        return ('{"ok":true,"mode":"same-folder","bridge":"ppt-local-folder","file":"' + (Escape-JsonStr $fname) + '","snapshot":' + $text + '}')
      }
    } catch {}
  }
  return ('{"ok":true,"mode":"same-folder","bridge":"ppt-local-folder","file":"' + (Escape-JsonStr $fname) + '","snapshot":null}')
}

function Write-BackupJson([string]$body, [string]$userParam) {
  $fname = Safe-BackupFileName $userParam
  try {
    $parsed = ConvertFrom-Json $body
    if ($parsed.teacher -and $parsed.teacher.username) {
      $fname = Safe-BackupFileName ([string]$parsed.teacher.username)
    }
  } catch {}
  $backupPath = Join-Path $dir $fname
  $tmpPath = $backupPath + '.tmp'
  [System.IO.File]::WriteAllText($tmpPath, $body, $utf8)
  Move-Item -LiteralPath $tmpPath -Destination $backupPath -Force
  $ts = (Get-Date).ToString('HH:mm:ss')
  Write-Host ('[' + $ts + '] Auto-saved -> ' + $fname) -ForegroundColor Green
  return ('{"ok":true,"mode":"same-folder","bridge":"ppt-local-folder","file":"' + (Escape-JsonStr $fname) + '"}')
}

function Build-PingJson() {
  return ('{"ok":true,"app":"ClassArena","bridge":"ppt-local-folder","dir":"' + (Escape-JsonStr $dir) + '","htmlFile":"' + (Escape-JsonStr $htmlName) + '"}')
}

# Reuse existing bridge if already running for this exact folder
for ($p = 47831; $p -le 47840; $p++) {
  try {
    $wc = New-Object System.Net.WebClient
    $wc.Encoding = $utf8
    $pingRaw = $wc.DownloadString('http://127.0.0.1:' + $p + '/__offline_ping')
    $pingObj = ConvertFrom-Json $pingRaw
    if ($pingObj.ok -and $pingObj.bridge -eq 'ppt-local-folder' -and ([string]$pingObj.dir).ToLowerInvariant() -eq $dir.ToLowerInvariant()) {
      $existingUrl = ('http://127.0.0.1:' + $p + '/' + $escapedName)
      Write-Host ('Auto-save server already running on port ' + $p + '. Opening browser...') -ForegroundColor Cyan
      Start-Process $existingUrl
      exit 0
    }
  } catch {}
}

$listener = $null
$port = 47831
for ($p = 47831; $p -le 47840; $p++) {
  $l = $null
  try {
    $l = New-Object System.Net.HttpListener
    $l.Prefixes.Add(('http://127.0.0.1:' + $p + '/'))
    $l.Start()
    $listener = $l
    $port = $p
    break
  } catch {
    if ($l) { try { $l.Close() } catch {} }
  }
}

if ($listener) {
  $launchUrl = ('http://127.0.0.1:' + $port + '/' + $escapedName)
  Write-Host '============================================================'
  Write-Host '  PPT Class Arena - Same-Folder Auto-Save Active'
  Write-Host ('  Folder : ' + $dir)
  Write-Host ('  App    : ' + $htmlName)
  Write-Host ('  URL    : ' + $launchUrl)
  Write-Host '  Backups are saved automatically into this exact folder.'
  Write-Host '  Keep this window open while using the app.'
  Write-Host '============================================================'
  Start-Process $launchUrl

  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response
    try {
      $res.Headers.Add('Access-Control-Allow-Origin', '*')
      $res.Headers.Add('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
      $res.Headers.Add('Access-Control-Allow-Headers', 'Content-Type')
      $res.Headers.Add('Access-Control-Allow-Private-Network', 'true')
      $res.Headers.Add('Cache-Control', 'no-store')

      if ($req.HttpMethod -eq 'OPTIONS') {
        $res.StatusCode = 204
      } else {
        $rawPath = [Uri]::UnescapeDataString($req.Url.AbsolutePath.TrimStart('/'))
        if ($rawPath -eq '' -or $rawPath -eq $htmlName -or $rawPath -eq 'index.html') {
          $bytes = [System.IO.File]::ReadAllBytes($htmlFile)
          $res.ContentType = 'text/html; charset=utf-8'
          $res.ContentLength64 = $bytes.Length
          $res.OutputStream.Write($bytes, 0, $bytes.Length)
        } elseif ($rawPath -eq 'favicon.ico') {
          $res.StatusCode = 204
        } elseif ($rawPath -eq '__offline_ping') {
          $bytes = $utf8.GetBytes((Build-PingJson))
          $res.ContentType = 'application/json; charset=utf-8'
          $res.ContentLength64 = $bytes.Length
          $res.OutputStream.Write($bytes, 0, $bytes.Length)
        } elseif ($rawPath -eq '__offline_backup') {
          $userParam = $req.QueryString['username']
          if ($req.HttpMethod -eq 'GET') {
            $outJson = Read-BackupJson (Safe-BackupFileName $userParam)
            $bytes = $utf8.GetBytes($outJson)
            $res.ContentType = 'application/json; charset=utf-8'
            $res.ContentLength64 = $bytes.Length
            $res.OutputStream.Write($bytes, 0, $bytes.Length)
          } elseif ($req.HttpMethod -eq 'POST') {
            $sr = New-Object System.IO.StreamReader($req.InputStream, $utf8)
            $body = $sr.ReadToEnd()
            $sr.Dispose()
            $okJson = Write-BackupJson $body $userParam
            $okBytes = $utf8.GetBytes($okJson)
            $res.ContentType = 'application/json; charset=utf-8'
            $res.ContentLength64 = $okBytes.Length
            $res.OutputStream.Write($okBytes, 0, $okBytes.Length)
          } else {
            $res.StatusCode = 405
          }
        } else {
          $res.StatusCode = 404
        }
      }
    } catch {
      try { $res.StatusCode = 500 } catch {}
    } finally {
      try { $res.OutputStream.Close() } catch {}
    }
  }
  exit 0
}

# Fallback raw TcpListener if HttpListener is restricted by policy
$tcp = $null
for ($p = 47831; $p -le 47840; $p++) {
  try {
    $t = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $p)
    $t.Start()
    $tcp = $t
    $port = $p
    break
  } catch {}
}
if (-not $tcp) {
  Write-Host '[ERROR] Could not bind local port 47831-47840.' -ForegroundColor Red
  Read-Host 'Press Enter to exit'
  exit 1
}

$launchUrl = ('http://127.0.0.1:' + $port + '/' + $escapedName)
Write-Host '============================================================'
Write-Host '  PPT Class Arena - Same-Folder Auto-Save Active (TCP Mode)'
Write-Host ('  Folder : ' + $dir)
Write-Host ('  App    : ' + $htmlName)
Write-Host ('  URL    : ' + $launchUrl)
Write-Host '  Keep this window open while using the app.'
Write-Host '============================================================'
Start-Process $launchUrl

function Send-TcpResponse($stream, [int]$code, [string]$status, [string]$ctype, [byte[]]$bodyBytes) {
  $hdr = "HTTP/1.1 $code $status\r\nAccess-Control-Allow-Origin: *\r\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type\r\nAccess-Control-Allow-Private-Network: true\r\nCache-Control: no-store\r\nConnection: close\r\nContent-Type: $ctype\r\nContent-Length: $($bodyBytes.Length)\r\n\r\n"
  $hdrBytes = [System.Text.Encoding]::ASCII.GetBytes($hdr)
  $stream.Write($hdrBytes, 0, $hdrBytes.Length)
  if ($bodyBytes.Length -gt 0) { $stream.Write($bodyBytes, 0, $bodyBytes.Length) }
  $stream.Flush()
}

while ($true) {
  $client = $tcp.AcceptTcpClient()
  try {
    $stream = $client.GetStream()
    $stream.ReadTimeout = 5000
    $ms = New-Object System.IO.MemoryStream
    $buf = New-Object byte[] 8192
    $hdrEnd = -1
    while ($true) {
      $read = $stream.Read($buf, 0, $buf.Length)
      if ($read -le 0) { break }
      $ms.Write($buf, 0, $read)
      $arr = $ms.ToArray()
      $rawSoFar = [System.Text.Encoding]::ASCII.GetString($arr)
      $hdrEnd = $rawSoFar.IndexOf("\r\n\r\n")
      if ($hdrEnd -ge 0) { break }
    }
    if ($hdrEnd -lt 0) { continue }
    $allBytes = $ms.ToArray()
    $hdrText = [System.Text.Encoding]::ASCII.GetString($allBytes, 0, $hdrEnd)
    $hdrLines = $hdrText -split "\r\n"
    $reqParts = $hdrLines[0] -split ' '
    $method = $reqParts[0].ToUpperInvariant()
    $fullTarget = if ($reqParts.Length -gt 1) { $reqParts[1] } else { '/' }
    $contentLen = 0
    foreach ($hl in $hdrLines) {
      if ($hl -match '^Content-Length:\s*(\d+)') { $contentLen = [int]$Matches[1] }
    }
    $bodyStart = $hdrEnd + 4
    while (($ms.Length - $bodyStart) -lt $contentLen) {
      $read = $stream.Read($buf, 0, $buf.Length)
      if ($read -le 0) { break }
      $ms.Write($buf, 0, $read)
    }
    $allBytes = $ms.ToArray()
    $bodyText = ''
    if ($contentLen -gt 0 -and $allBytes.Length -ge ($bodyStart + $contentLen)) {
      $bodyText = $utf8.GetString($allBytes, $bodyStart, $contentLen)
    }

    $qIdx = $fullTarget.IndexOf('?')
    $pathOnly = if ($qIdx -ge 0) { $fullTarget.Substring(0, $qIdx) } else { $fullTarget }
    $queryStr = if ($qIdx -ge 0) { $fullTarget.Substring($qIdx + 1) } else { '' }
    $rawPath = [Uri]::UnescapeDataString($pathOnly.TrimStart('/'))
    $userParam = 'teacher'
    if ($queryStr -match '(?:^|&)username=([^&]+)') {
      $userParam = [Uri]::UnescapeDataString($Matches[1])
    }

    if ($method -eq 'OPTIONS') {
      Send-TcpResponse $stream 204 'No Content' 'text/plain' ([byte[]]@())
    } elseif ($rawPath -eq '' -or $rawPath -eq $htmlName -or $rawPath -eq 'index.html') {
      $bytes = [System.IO.File]::ReadAllBytes($htmlFile)
      Send-TcpResponse $stream 200 'OK' 'text/html; charset=utf-8' $bytes
    } elseif ($rawPath -eq 'favicon.ico') {
      Send-TcpResponse $stream 204 'No Content' 'text/plain' ([byte[]]@())
    } elseif ($rawPath -eq '__offline_ping') {
      Send-TcpResponse $stream 200 'OK' 'application/json; charset=utf-8' ($utf8.GetBytes((Build-PingJson)))
    } elseif ($rawPath -eq '__offline_backup') {
      if ($method -eq 'GET') {
        $outJson = Read-BackupJson (Safe-BackupFileName $userParam)
        Send-TcpResponse $stream 200 'OK' 'application/json; charset=utf-8' ($utf8.GetBytes($outJson))
      } elseif ($method -eq 'POST') {
        $okJson = Write-BackupJson $bodyText $userParam
        Send-TcpResponse $stream 200 'OK' 'application/json; charset=utf-8' ($utf8.GetBytes($okJson))
      } else {
        Send-TcpResponse $stream 405 'Method Not Allowed' 'text/plain' ([byte[]]@())
      }
    } else {
      Send-TcpResponse $stream 404 'Not Found' 'text/plain' ([byte[]]@())
    }
  } catch {} finally {
    try { $client.Close() } catch {}
  }
}
`.trim();

  return psScript;
}

export function buildWindowsOfflineLauncherBat(htmlFilename: string): string {
  const psScript = buildWindowsOfflineLauncherScript(htmlFilename);
  const encoded = Buffer.from(psScript, 'utf16le').toString('base64');
  const batLines = [
    '@echo off',
    'setlocal',
    'chcp 65001 >nul',
    'title PPT Class Arena - Offline Auto-Save',
    'set "PPT_APP_DIR=%~dp0"',
    `set "PPT_HTML_FILE=${htmlFilename.replace(/"/g, '')}"`,
    `powershell -NoProfile -ExecutionPolicy Bypass -EncodedCommand ${encoded}`,
    'if errorlevel 1 pause',
    '',
  ];
  return batLines.join('\r\n');
}
