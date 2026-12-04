import { ClassRoom, Language } from '../types/league';

export interface OfflineBackupSnapshot {
  app: string;
  version: 1;
  updatedAt: string;
  teacher: {
    username: string;
    fullName: string;
  };
  summary: {
    classesCount: number;
    totalStudents: number;
    totalMatches: number;
    classNames: string[];
  };
  activeClassId: string | null;
  classes: ClassRoom[];
  settings?: {
    lang: Language;
    isDark: boolean;
    autoSpotlight: boolean;
  };
  bundleId?: string;
}

interface FileSystemWritableStreamLike {
  write: (data: string) => Promise<void>;
  close: () => Promise<void>;
}

export interface FileSystemFileHandleLike {
  name?: string;
  queryPermission?: (desc?: { mode?: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (desc?: { mode?: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
  createWritable: () => Promise<FileSystemWritableStreamLike>;
}

interface FileSystemDirectoryHandleLike {
  getFileHandle: (
    name: string,
    opts?: { create?: boolean }
  ) => Promise<FileSystemFileHandleLike>;
}

const DB_NAME = 'ppt_offline_backup_db';
const STORE_NAME = 'kv';
const DB_VERSION = 1;

let activeBridgeBaseUrl = '';

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function isHttpOrigin(): boolean {
  try {
    return typeof window !== 'undefined' && window.location.protocol.startsWith('http');
  } catch {
    return false;
  }
}

function isFileOrigin(): boolean {
  try {
    return typeof window !== 'undefined' && window.location.protocol === 'file:';
  } catch {
    return false;
  }
}

function normalizeDirPath(raw: string): string {
  let clean = raw.replace(/\\/g, '/').replace(/\/+$/, '');
  if (/^\/[a-zA-Z]:\//.test(clean)) {
    clean = clean.slice(1);
  }
  return clean.toLowerCase();
}

function getCurrentFileDirAndName(): { dir: string; file: string } | null {
  if (!isFileOrigin()) return null;
  try {
    const decoded = decodeURIComponent(window.location.pathname || '');
    const lastSlash = decoded.lastIndexOf('/');
    if (lastSlash < 0) return null;
    const rawDir = decoded.slice(0, lastSlash);
    const file = decoded.slice(lastSlash + 1);
    return { dir: normalizeDirPath(rawDir), file: file.toLowerCase() };
  } catch {
    return null;
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 500
): Promise<Response | null> {
  try {
    const ctrl = new AbortController();
    const tid = window.setTimeout(() => ctrl.abort(), timeoutMs);
    const resp = await fetch(url, { ...init, signal: ctrl.signal });
    window.clearTimeout(tid);
    return resp;
  } catch {
    return null;
  }
}

export async function probeSameFolderBackup(
  username: string,
  opts?: { isOfflineBundle?: boolean }
): Promise<{
  available: boolean;
  isLocalFolderBridge?: boolean;
  file?: string;
  snapshot?: OfflineBackupSnapshot | null;
}> {
  const isOfflineBundle = Boolean(opts?.isOfflineBundle);

  if (isHttpOrigin()) {
    try {
      const resp = await fetch(`/__offline_backup?username=${encodeURIComponent(username)}`, {
        method: 'GET',
        cache: 'no-store',
      });
      if (resp.ok) {
        const ctype = resp.headers.get('content-type') || '';
        if (ctype.includes('application/json')) {
          const data = (await resp.json()) as {
            ok?: boolean;
            bridge?: string;
            file?: string;
            snapshot?: OfflineBackupSnapshot | null;
          };
          if (data?.ok) {
            activeBridgeBaseUrl = '';
            return {
              available: true,
              isLocalFolderBridge: data.bridge === 'ppt-local-folder' || isOfflineBundle,
              file: data.file,
              snapshot: data.snapshot ?? null,
            };
          }
        }
      }
    } catch {
      // fall through
    }
  }

  // Also check if START_OFFLINE.bat local bridge is running while HTML was opened via file://
  if (isOfflineBundle && isFileOrigin()) {
    const localInfo = getCurrentFileDirAndName();
    for (const port of [47831, 47832, 47833]) {
      const baseUrl = `http://127.0.0.1:${port}`;
      const pingResp = await fetchWithTimeout(`${baseUrl}/__offline_ping`, {
        method: 'GET',
        cache: 'no-store',
      });
      if (!pingResp || !pingResp.ok) continue;
      const pingData = (await pingResp.json().catch(() => null)) as {
        ok?: boolean;
        bridge?: string;
        dir?: string;
        htmlFile?: string;
      } | null;
      if (!pingData?.ok || pingData.bridge !== 'ppt-local-folder' || !pingData.dir) continue;

      if (localInfo) {
        const bridgeDir = normalizeDirPath(pingData.dir);
        if (bridgeDir !== localInfo.dir) continue;
      }

      const backupResp = await fetchWithTimeout(
        `${baseUrl}/__offline_backup?username=${encodeURIComponent(username)}`,
        { method: 'GET', cache: 'no-store' },
        900
      );
      if (!backupResp || !backupResp.ok) continue;
      const data = (await backupResp.json().catch(() => null)) as {
        ok?: boolean;
        file?: string;
        snapshot?: OfflineBackupSnapshot | null;
      } | null;
      if (data?.ok) {
        activeBridgeBaseUrl = baseUrl;
        return {
          available: true,
          isLocalFolderBridge: true,
          file: data.file,
          snapshot: data.snapshot ?? null,
        };
      }
    }
  }

  return { available: false };
}

async function pushSameFolderBackup(snapshot: OfflineBackupSnapshot): Promise<string | null> {
  if (!isHttpOrigin() && !activeBridgeBaseUrl) return null;
  try {
    const resp = await fetch(
      `${activeBridgeBaseUrl}/__offline_backup?username=${encodeURIComponent(
        snapshot.teacher.username || 'teacher'
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snapshot, null, 2),
        keepalive: true,
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json().catch(() => null)) as { ok?: boolean; file?: string } | null;
    if (data?.ok) return data.file || 'backup.json';
    return null;
  } catch {
    return null;
  }
}

export function beaconSameFolderBackup(snapshot: OfflineBackupSnapshot): void {
  if (!isHttpOrigin() && !activeBridgeBaseUrl) return;
  const url = `${activeBridgeBaseUrl}/__offline_backup?username=${encodeURIComponent(
    snapshot.teacher.username || 'teacher'
  )}`;
  const json = JSON.stringify(snapshot, null, 2);
  try {
    if (!activeBridgeBaseUrl && typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const ok = navigator.sendBeacon(
        url,
        new Blob([json], { type: 'application/json' })
      );
      if (ok) return;
    }
    void fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: json,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore
  }
}

export function getLocalSnapshotUpdatedAt(key: string): number {
  try {
    const val = Number(localStorage.getItem(`ppt_offline_snap_ts_${key}`) || '0');
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

export function markLocalSnapshotUpdatedAt(key: string, ms = Date.now()): void {
  try {
    localStorage.setItem(`ppt_offline_snap_ts_${key}`, String(ms));
  } catch {
    // ignore
  }
}

export function canPickBackupFile(): boolean {
  try {
    if (typeof window === 'undefined' || !window.isSecureContext) return false;
    const w = window as unknown as {
      showSaveFilePicker?: unknown;
      showDirectoryPicker?: unknown;
    };
    return (
      typeof w.showSaveFilePicker === 'function' ||
      typeof w.showDirectoryPicker === 'function'
    );
  } catch {
    return false;
  }
}

export async function pickAndSaveBackupHandle(
  backupKey: string,
  suggestedName: string
): Promise<{ handle: FileSystemFileHandleLike | null; blockedByOrigin: boolean }> {
  if (!canPickBackupFile()) {
    return { handle: null, blockedByOrigin: true };
  }
  const w = window as unknown as {
    showSaveFilePicker?: (opts: unknown) => Promise<FileSystemFileHandleLike>;
    showDirectoryPicker?: (opts: unknown) => Promise<FileSystemDirectoryHandleLike>;
  };

  if (typeof w.showSaveFilePicker === 'function') {
    try {
      const handle = await w.showSaveFilePicker({
        suggestedName,
        types: [
          {
            description: 'Class Arena Backup',
            accept: { 'application/json': ['.json'] },
          },
        ],
      });
      await idbSet(`handle_${backupKey}`, handle);
      return { handle, blockedByOrigin: false };
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') {
        return { handle: null, blockedByOrigin: false };
      }
      // Fall through to directory picker attempt or report blockedByOrigin
    }
  }

  if (typeof w.showDirectoryPicker === 'function') {
    try {
      const dirHandle = await w.showDirectoryPicker({
        id: 'ppt_backup_folder',
        mode: 'readwrite',
      });
      const handle = await dirHandle.getFileHandle(suggestedName, { create: true });
      await idbSet(`handle_${backupKey}`, handle);
      return { handle, blockedByOrigin: false };
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') {
        return { handle: null, blockedByOrigin: false };
      }
      return { handle: null, blockedByOrigin: true };
    }
  }

  return { handle: null, blockedByOrigin: true };
}

export async function pickBackupDirectoryFileHandle(
  backupKey: string,
  suggestedName: string
): Promise<{ handle: FileSystemFileHandleLike | null; blockedByOrigin: boolean }> {
  if (typeof window === 'undefined' || !window.isSecureContext) {
    return { handle: null, blockedByOrigin: true };
  }
  const w = window as unknown as {
    showDirectoryPicker?: (opts: unknown) => Promise<FileSystemDirectoryHandleLike>;
  };
  if (typeof w.showDirectoryPicker !== 'function') {
    return pickAndSaveBackupHandle(backupKey, suggestedName);
  }
  try {
    const dirHandle = await w.showDirectoryPicker({
      id: 'ppt_backup_folder',
      mode: 'readwrite',
    });
    const handle = await dirHandle.getFileHandle(suggestedName, { create: true });
    await idbSet(`handle_${backupKey}`, handle);
    return { handle, blockedByOrigin: false };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'AbortError') {
      return { handle: null, blockedByOrigin: false };
    }
    return pickAndSaveBackupHandle(backupKey, suggestedName);
  }
}

export async function loadSavedBackupHandle(
  backupKey: string
): Promise<FileSystemFileHandleLike | null> {
  return idbGet<FileSystemFileHandleLike>(`handle_${backupKey}`);
}

export async function loadSavedSnapshot(
  backupKey: string
): Promise<OfflineBackupSnapshot | null> {
  return idbGet<OfflineBackupSnapshot>(`snapshot_${backupKey}`);
}

const activeWriteBundles = new Set<string>();
const pendingWrites = new Map<
  string,
  {
    snapshot: OfflineBackupSnapshot;
    fileHandle: FileSystemFileHandleLike | null;
    allowRequestPermission: boolean;
    useSameFolderBridge: boolean;
  }
>();

export interface BackupPersistResult {
  wroteDisk: boolean;
  needsPermission: boolean;
  sameFolderFile?: string;
}

async function writeSnapshotOnce(
  backupKey: string,
  snapshot: OfflineBackupSnapshot,
  fileHandle: FileSystemFileHandleLike | null,
  allowRequestPermission: boolean,
  useSameFolderBridge: boolean
): Promise<BackupPersistResult> {
  await idbSet(`snapshot_${backupKey}`, snapshot);

  if (useSameFolderBridge) {
    const file = await pushSameFolderBackup(snapshot);
    if (file) {
      return { wroteDisk: true, needsPermission: false, sameFolderFile: file };
    }
  }

  if (!fileHandle) return { wroteDisk: false, needsPermission: false };
  try {
    let perm: 'granted' | 'denied' | 'prompt' = 'granted';
    if (fileHandle.queryPermission) {
      perm = await fileHandle.queryPermission({ mode: 'readwrite' });
    }
    if (perm !== 'granted' && allowRequestPermission && fileHandle.requestPermission) {
      perm = await fileHandle.requestPermission({ mode: 'readwrite' });
    }
    if (perm !== 'granted') {
      return { wroteDisk: false, needsPermission: true };
    }
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(snapshot, null, 2));
    await writable.close();
    return { wroteDisk: true, needsPermission: false };
  } catch {
    return { wroteDisk: false, needsPermission: true };
  }
}

export async function persistOfflineSnapshotSilently(
  backupKey: string,
  snapshot: OfflineBackupSnapshot,
  fileHandle: FileSystemFileHandleLike | null,
  allowRequestPermission = false,
  useSameFolderBridge = false
): Promise<BackupPersistResult> {
  if (activeWriteBundles.has(backupKey)) {
    pendingWrites.set(backupKey, {
      snapshot,
      fileHandle,
      allowRequestPermission,
      useSameFolderBridge,
    });
    return { wroteDisk: false, needsPermission: false };
  }

  activeWriteBundles.add(backupKey);
  let lastResult: BackupPersistResult = { wroteDisk: false, needsPermission: false };
  try {
    lastResult = await writeSnapshotOnce(
      backupKey,
      snapshot,
      fileHandle,
      allowRequestPermission,
      useSameFolderBridge
    );
    while (pendingWrites.has(backupKey)) {
      const next = pendingWrites.get(backupKey)!;
      pendingWrites.delete(backupKey);
      lastResult = await writeSnapshotOnce(
        backupKey,
        next.snapshot,
        next.fileHandle,
        next.allowRequestPermission,
        next.useSameFolderBridge
      );
    }
  } finally {
    activeWriteBundles.delete(backupKey);
  }
  return lastResult;
}

export function getCurrentOfflineHtmlFilename(): string {
  try {
    if (typeof window !== 'undefined') {
      const decoded = decodeURIComponent(window.location.pathname || '');
      const base = decoded.split('/').pop() || '';
      if (base.toLowerCase().endsWith('.html')) return base;
    }
  } catch {
    // ignore
  }
  return '';
}

function encodeUtf16LeBase64(text: string): string {
  const bytes = new Uint8Array(text.length * 2);
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bytes[i * 2] = code & 0xff;
    bytes[i * 2 + 1] = (code >>> 8) & 0xff;
  }
  let bin = '';
  const chunkSize = 0x4000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    bin += String.fromCharCode(...sub);
  }
  return btoa(bin);
}

export function downloadWindowsLauncherBat(htmlFilename?: string): void {
  const targetHtml = (htmlFilename || getCurrentOfflineHtmlFilename()).replace(/"/g, '');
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

for ($p = 47831; $p -le 47840; $p++) {
  try {
    $wc = New-Object System.Net.WebClient
    $wc.Encoding = $utf8
    $pingRaw = $wc.DownloadString('http://127.0.0.1:' + $p + '/__offline_ping')
    $pingObj = ConvertFrom-Json $pingRaw
    if ($pingObj.ok -and $pingObj.bridge -eq 'ppt-local-folder' -and ([string]$pingObj.dir).ToLowerInvariant() -eq $dir.ToLowerInvariant()) {
      Start-Process ('http://127.0.0.1:' + $p + '/' + $escapedName)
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
          } else { $res.StatusCode = 405 }
        } else { $res.StatusCode = 404 }
      }
    } catch { try { $res.StatusCode = 500 } catch {} } finally { try { $res.OutputStream.Close() } catch {} }
  }
  exit 0
}
`.trim();

  const encoded = encodeUtf16LeBase64(psScript);
  const batContent = [
    '@echo off',
    'setlocal',
    'chcp 65001 >nul',
    'title PPT Class Arena - Offline Auto-Save',
    'set "PPT_APP_DIR=%~dp0"',
    `set "PPT_HTML_FILE=${targetHtml}"`,
    `powershell -NoProfile -ExecutionPolicy Bypass -EncodedCommand ${encoded}`,
    'if errorlevel 1 pause',
    '',
  ].join('\r\n');

  const blob = new Blob([batContent], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'START_OFFLINE.bat';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
