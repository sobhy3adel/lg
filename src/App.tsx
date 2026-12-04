import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lock } from 'lucide-react';
import { TopBar } from './components/TopBar';
import { WorkspaceToolbar } from './components/WorkspaceToolbar';
import { NewsTicker } from './components/NewsTicker';
import { PointsBoard } from './components/PointsBoard';
import { StandingsTable } from './components/StandingsTable';
import { LiveMatchArena } from './components/LiveMatchArena';
import { RandomDrawStage } from './components/RandomDrawStage';
import { NewsAndClassesView } from './components/NewsAndClassesView';
import { BroadcastSpotlight } from './components/BroadcastSpotlight';
import { SplashIntro } from './components/SplashIntro';
import { ActivityTimerOverlay, TimerViewMode } from './components/ActivityTimerOverlay';
import { TeacherLoginGate } from './components/TeacherLoginGate';
import {
  AddStudentsModal,
  BackupCenterModal,
  CreateClassModal,
  EditClassModal,
  EditStudentModal,
  HelpModal,
  PasswordPromptModal,
} from './components/Modals';
import {
  ClassRoom,
  CompetitionImpact,
  EditableCategory,
  Language,
  MatchOutcome,
  MatchRecord,
  NewsItem,
  Student,
  StudentProgressDelta,
  TabId,
  UndoAction,
} from './types/league';
import { OfflineLicensePayload, TeacherSession } from './types/auth';
import {
  buildSpotlightCandidates,
  calculateTotalPoints,
  createDemoClass,
  hydrateClass,
  hydrateStudent,
  sortStandings,
  SpotlightData,
} from './utils/leagueHelpers';
import { formatPointsCount, getCategoryLabel, getStrings, PPT_LOGO_URL } from './utils/i18n';
import { soundEngine } from './utils/sound';
import { launchCelebrationConfetti } from './utils/confetti';
import {
  beaconSameFolderBackup,
  canPickBackupFile,
  downloadWindowsLauncherBat,
  FileSystemFileHandleLike,
  getLocalSnapshotUpdatedAt,
  loadSavedBackupHandle,
  loadSavedSnapshot,
  markLocalSnapshotUpdatedAt,
  persistOfflineSnapshotSilently,
  pickAndSaveBackupHandle,
  pickBackupDirectoryFileHandle,
  probeSameFolderBackup,
} from './utils/offlineBackup';
import { readDomEnvelope } from './utils/offlineIntegrity';

const STORAGE_KEY_CLASSES = 'classroomPointsClasses';
const STORAGE_KEY_ACTIVE_ID = 'pptLeagueActiveClassId';
const STORAGE_KEY_THEME = 'pptLeagueTheme';
const STORAGE_KEY_LANG = 'pptLeagueLang';
const STORAGE_KEY_AUTO_SPOTLIGHT = 'pptLeagueAutoSpotlight';
const SPOTLIGHT_DURATION_MS = 7000;
const SPOTLIGHT_INTERVAL_MS = 28000;
const OFFLINE_BACKUP_INTERVAL_MS = 5000;
const OFFLINE_BACKUP_DEBOUNCE_MS = 350;

export interface OvertakeEvent {
  studentId: string;
  studentName: string;
  newRank: number;
  passedNames: string[];
  timestamp: number;
}

export interface AppProps {
  isOfflineBundle?: boolean;
  offlineLicense?: OfflineLicensePayload;
  offlineTampered?: boolean;
}

export default function App({
  isOfflineBundle = false,
  offlineLicense,
  offlineTampered = false,
}: AppProps = {}) {
  const [teacherSession, setTeacherSession] = useState<TeacherSession | null>(() => {
    if (isOfflineBundle) return null;
    try {
      const raw = sessionStorage.getItem('pptTeacherSession');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as TeacherSession;
      if (parsed?.token && parsed?.teacher && Date.now() <= parsed.teacher.expiresAt) {
        return parsed;
      }
    } catch {
      // ignore
    }
    return null;
  });
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<boolean>(false);
  const [offlineRuntimeTampered, setOfflineRuntimeTampered] = useState<boolean>(
    Boolean(isOfflineBundle && (offlineTampered || !offlineLicense))
  );
  const [offlineExpiredLock, setOfflineExpiredLock] = useState<boolean>(() => {
    if (!isOfflineBundle || !offlineLicense) return false;
    const now = Date.now();
    if (now > offlineLicense.expiresAt || now < offlineLicense.issuedAt - 120000) return true;
    try {
      const wmKey = `ppt_offline_wm_${offlineLicense.bundleId}`;
      const prev = Number(localStorage.getItem(wmKey) || '0');
      if (prev > 0 && now + 120000 < prev) return true;
    } catch {
      // ignore storage failure
    }
    return false;
  });
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LANG);
      return saved === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });

  const s = useMemo(() => getStrings(lang), [lang]);

  const classesStorageKey = offlineLicense
    ? `${STORAGE_KEY_CLASSES}_${offlineLicense.bundleId}`
    : STORAGE_KEY_CLASSES;
  const activeIdStorageKey = offlineLicense
    ? `${STORAGE_KEY_ACTIVE_ID}_${offlineLicense.bundleId}`
    : STORAGE_KEY_ACTIVE_ID;

  const [classes, setClasses] = useState<ClassRoom[]>(() => {
    try {
      const raw = localStorage.getItem(classesStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.map((c, idx) => hydrateClass(c, idx));
        }
      }
    } catch {
      // ignore corrupted storage
    }
    return [];
  });

  const [currentClassId, setCurrentClassId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(activeIdStorageKey);
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState<TabId>('points');
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME);
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });
  const [isMuted, setIsMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const [lastOvertake, setLastOvertake] = useState<OvertakeEvent | null>(null);
  const [lastUpdateTick, setLastUpdateTick] = useState<number>(0);
  const [toast, setToast] = useState<{
    message: string;
    tone: 'success' | 'info' | 'danger';
  } | null>(null);

  // TV Broadcast Spotlight state (defaults to OFF so there's zero unsolicited distraction)
  const [autoSpotlight, setAutoSpotlight] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_AUTO_SPOTLIGHT) === 'true';
    } catch {
      return false;
    }
  });
  const [resumeAutoSpotlightOnBoard, setResumeAutoSpotlightOnBoard] = useState<boolean>(false);
  const [activeSpotlight, setActiveSpotlight] = useState<SpotlightData | null>(null);
  const spotlightCursorRef = useRef(0);
  const spotlightHideTimerRef = useRef<number | null>(null);

  const [matchHomePreselect, setMatchHomePreselect] = useState<string | null>(null);
  const [matchAwayPreselect, setMatchAwayPreselect] = useState<string | null>(null);
  const [matchPreselectNonce, setMatchPreselectNonce] = useState<number>(0);

  // Startup TV Broadcast Intro & Post-Competition Standings Impact
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [lastCompetitionImpact, setLastCompetitionImpact] =
    useState<CompetitionImpact | null>(null);

  // Global TV Broadcast Activity Timer State
  const [timerViewMode, setTimerViewMode] = useState<TimerViewMode>('closed');
  const [timerTotalSeconds, setTimerTotalSeconds] = useState<number>(120);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number>(120);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [timerLabel, setTimerLabel] = useState<string>('');

  const [isCreateClassOpen, setIsCreateClassOpen] = useState(false);
  const [isAddStudentsOpen, setIsAddStudentsOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [isEditClassOpen, setIsEditClassOpen] = useState(false);
  const [passwordTargetClass, setPasswordTargetClass] = useState<ClassRoom | null>(null);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isBackupCenterOpen, setIsBackupCenterOpen] = useState(false);

  const isAuthorized = Boolean(
    (isOfflineBundle &&
      offlineLicense &&
      !offlineTampered &&
      !offlineRuntimeTampered &&
      !offlineExpiredLock) ||
      (!isOfflineBundle && teacherSession)
  );

  const anyModalOpen =
    !isAuthorized ||
    showSplash ||
    timerViewMode === 'fullscreen' ||
    isCreateClassOpen ||
    isAddStudentsOpen ||
    Boolean(editingStudent) ||
    isEditClassOpen ||
    Boolean(passwordTargetClass) ||
    isHelpOpen ||
    isBackupCenterOpen;

  const currentClass = useMemo(() => {
    if (classes.length === 0) return null;
    const found = classes.find((c) => c.id === currentClassId);
    return found || classes[0];
  }, [classes, currentClassId]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = s.documentTitle;
    try {
      localStorage.setItem(STORAGE_KEY_LANG, lang);
    } catch {
      // ignore
    }
  }, [lang, s.documentTitle]);

  useEffect(() => {
    if (isOfflineBundle) return;
    try {
      if (teacherSession) {
        sessionStorage.setItem('pptTeacherSession', JSON.stringify(teacherSession));
      } else {
        sessionStorage.removeItem('pptTeacherSession');
      }
    } catch {
      // ignore
    }
  }, [isOfflineBundle, teacherSession]);

  const backupKey = useMemo(() => {
    if (offlineLicense) return offlineLicense.bundleId;
    if (teacherSession?.teacher?.username) return `online_${teacherSession.teacher.username}`;
    return null;
  }, [offlineLicense, teacherSession]);

  const backupHandleRef = useRef<FileSystemFileHandleLike | null>(null);
  const sameFolderBridgeRef = useRef<boolean>(false);
  const serverSyncRef = useRef<boolean>(false);
  const didHydrateBackupRef = useRef<boolean>(false);
  const [backupFileLinked, setBackupFileLinked] = useState<boolean>(false);
  const [backupMode, setBackupMode] = useState<
    'same-folder' | 'handle' | 'needs-permission' | 'browser-only'
  >('browser-only');
  const [lastDiskSaveAt, setLastDiskSaveAt] = useState<number | null>(null);
  const [justSavedWorkspace, setJustSavedWorkspace] = useState<boolean>(false);
  const savedIndicatorTimerRef = useRef<number | null>(null);
  const classesRef = useRef<ClassRoom[]>(classes);
  const currentClassIdRef = useRef<string | null>(currentClass?.id || currentClassId);

  classesRef.current = classes;
  currentClassIdRef.current = currentClass?.id || currentClassId;

  useEffect(() => {
    classesRef.current = classes;
    try {
      localStorage.setItem(classesStorageKey, JSON.stringify(classes));
      if (backupKey && didHydrateBackupRef.current) {
        markLocalSnapshotUpdatedAt(backupKey);
      }
    } catch {
      // ignore
    }
  }, [classes, classesStorageKey, backupKey]);

  useEffect(() => {
    const resolvedActiveId = currentClass?.id || currentClassId;
    currentClassIdRef.current = resolvedActiveId;
    try {
      if (resolvedActiveId) {
        localStorage.setItem(activeIdStorageKey, resolvedActiveId);
      }
    } catch {
      // ignore
    }
  }, [currentClass?.id, currentClassId, activeIdStorageKey]);

  const buildBackupSnapshot = useCallback(
    (sourceClasses?: ClassRoom[], sourceActiveClassId?: string | null) => {
      const activeClasses = sourceClasses ?? classesRef.current;
      const resolvedActiveId =
        sourceActiveClassId !== undefined
          ? sourceActiveClassId
          : currentClassIdRef.current || activeClasses[0]?.id || null;
      const totalStudents = activeClasses.reduce((sum, cls) => sum + cls.students.length, 0);
      const totalMatches = activeClasses.reduce(
        (sum, cls) => sum + (cls.matches ? cls.matches.length : 0),
        0
      );

      return {
        app: 'Class Arena - تحدي الفصل',
        version: 1 as const,
        updatedAt: new Date().toISOString(),
        teacher: {
          username: offlineLicense?.username || teacherSession?.teacher?.username || 'teacher',
          fullName: offlineLicense?.fullName || teacherSession?.teacher?.fullName || 'Teacher',
        },
        summary: {
          classesCount: activeClasses.length,
          totalStudents,
          totalMatches,
          classNames: activeClasses.map((c) => c.name),
        },
        activeClassId: resolvedActiveId,
        classes: activeClasses,
        settings: {
          lang,
          isDark,
          autoSpotlight,
        },
        ...(offlineLicense ? { bundleId: offlineLicense.bundleId } : {}),
      };
    },
    [offlineLicense, teacherSession, lang, isDark, autoSpotlight]
  );

  // Silent Same-Folder Bridge + IndexedDB + FileSystem Backup every 5 seconds & on tab hide
  useEffect(() => {
    if (!backupKey || offlineTampered || offlineRuntimeTampered) return;
    let cancelled = false;
    didHydrateBackupRef.current = false;
    sameFolderBridgeRef.current = false;
    serverSyncRef.current = false;

    const activeUsername =
      offlineLicense?.username || teacherSession?.teacher?.username || 'teacher';

    const flushBackupNow = () => {
      if (!didHydrateBackupRef.current) return;
      const snap = buildBackupSnapshot();
      const useBridge = sameFolderBridgeRef.current || serverSyncRef.current;
      persistOfflineSnapshotSilently(
        backupKey,
        snap,
        backupHandleRef.current,
        false,
        useBridge
      ).then((res) => {
        if (!cancelled) {
          if (sameFolderBridgeRef.current) {
            setBackupFileLinked(true);
            setBackupMode('same-folder');
            if (res.wroteDisk) setLastDiskSaveAt(Date.now());
          } else if (res.wroteDisk) {
            setBackupFileLinked(true);
            if (backupHandleRef.current) setBackupMode('handle');
            setLastDiskSaveAt(Date.now());
          } else if (res.needsPermission) {
            setBackupFileLinked(false);
            setBackupMode('needs-permission');
          }
        }
      });
    };

    const flushBeaconOnLeave = () => {
      if (!didHydrateBackupRef.current) return;
      const snap = buildBackupSnapshot();
      if (sameFolderBridgeRef.current || serverSyncRef.current) {
        beaconSameFolderBackup(snap);
      }
      void persistOfflineSnapshotSilently(
        backupKey,
        snap,
        backupHandleRef.current,
        false,
        sameFolderBridgeRef.current || serverSyncRef.current
      );
    };

    (async () => {
      try {
        // 1) Check same-folder local bridge (START_OFFLINE.bat on http:// or file://)
        const probe = await probeSameFolderBackup(activeUsername, { isOfflineBundle });
        if (!cancelled && probe.available) {
          if (probe.isLocalFolderBridge) {
            sameFolderBridgeRef.current = true;
            setBackupFileLinked(true);
            setBackupMode('same-folder');
            if (probe.snapshot && Array.isArray(probe.snapshot.classes)) {
              const diskMs = Date.parse(probe.snapshot.updatedAt || '') || 0;
              const localMs = getLocalSnapshotUpdatedAt(backupKey);
              const shouldRestoreFromDisk =
                (classesRef.current.length === 0 && probe.snapshot.classes.length > 0) ||
                (isOfflineBundle && diskMs > localMs + 2000);
              if (shouldRestoreFromDisk) {
                const hydrated = probe.snapshot.classes.map((c, idx) => hydrateClass(c, idx));
                classesRef.current = hydrated;
                if (probe.snapshot.activeClassId) {
                  currentClassIdRef.current = probe.snapshot.activeClassId;
                  setCurrentClassId(probe.snapshot.activeClassId);
                }
                setClasses(hydrated);
                if (diskMs > 0) markLocalSnapshotUpdatedAt(backupKey, diskMs);
              }
            }
          } else if (!isOfflineBundle) {
            serverSyncRef.current = true;
          }
        }

        // 2) Load File System Access handle if not using local folder bridge
        if (!cancelled && !sameFolderBridgeRef.current) {
          const savedHandle = await loadSavedBackupHandle(backupKey);
          if (!cancelled && savedHandle) {
            backupHandleRef.current = savedHandle;
            if (savedHandle.queryPermission) {
              const perm = await savedHandle
                .queryPermission({ mode: 'readwrite' })
                .catch(() => 'prompt');
              if (!cancelled) {
                setBackupFileLinked(perm === 'granted');
                setBackupMode(perm === 'granted' ? 'handle' : 'needs-permission');
              }
            }
          }
        }

        // 3) Fallback restore from IndexedDB in offline mode when workspace is empty
        if (!cancelled && isOfflineBundle && classesRef.current.length === 0) {
          const snap = await loadSavedSnapshot(backupKey);
          if (!cancelled && snap && Array.isArray(snap.classes) && snap.classes.length > 0) {
            const hydrated = snap.classes.map((c, idx) => hydrateClass(c, idx));
            classesRef.current = hydrated;
            if (snap.activeClassId) currentClassIdRef.current = snap.activeClassId;
            setClasses(hydrated);
            if (snap.activeClassId) setCurrentClassId(snap.activeClassId);
          }
        }
      } finally {
        if (!cancelled) {
          didHydrateBackupRef.current = true;
          // Create/update backup file immediately once hydrated
          flushBackupNow();
        }
      }
    })();

    const timerId = window.setInterval(flushBackupNow, OFFLINE_BACKUP_INTERVAL_MS);
    const onVisibilityOrHide = () => {
      if (document.visibilityState === 'hidden') {
        flushBeaconOnLeave();
      }
    };
    window.addEventListener('pagehide', flushBeaconOnLeave);
    window.addEventListener('beforeunload', flushBeaconOnLeave);
    document.addEventListener('visibilitychange', onVisibilityOrHide);

    return () => {
      cancelled = true;
      window.clearInterval(timerId);
      window.removeEventListener('pagehide', flushBeaconOnLeave);
      window.removeEventListener('beforeunload', flushBeaconOnLeave);
      document.removeEventListener('visibilitychange', onVisibilityOrHide);
    };
  }, [
    backupKey,
    isOfflineBundle,
    offlineTampered,
    offlineRuntimeTampered,
    offlineLicense?.username,
    teacherSession?.teacher?.username,
    buildBackupSnapshot,
  ]);

  // Immediate silent backup whenever any class, student, point, or news changes
  useEffect(() => {
    if (!backupKey || offlineTampered || offlineRuntimeTampered) return;
    if (!didHydrateBackupRef.current) return;
    let cancelled = false;
    const debounceId = window.setTimeout(() => {
      if (!didHydrateBackupRef.current) return;
      const snap = buildBackupSnapshot(classes, currentClass?.id || currentClassId);
      const useBridge = sameFolderBridgeRef.current || serverSyncRef.current;
      persistOfflineSnapshotSilently(
        backupKey,
        snap,
        backupHandleRef.current,
        false,
        useBridge
      ).then((res) => {
        if (!cancelled) {
          if (sameFolderBridgeRef.current) {
            setBackupFileLinked(true);
            setBackupMode('same-folder');
            if (res.wroteDisk) setLastDiskSaveAt(Date.now());
          } else if (res.wroteDisk) {
            setBackupFileLinked(true);
            if (backupHandleRef.current) setBackupMode('handle');
            setLastDiskSaveAt(Date.now());
          } else if (res.needsPermission) {
            setBackupFileLinked(false);
            setBackupMode('needs-permission');
          }
        }
      });
    }, OFFLINE_BACKUP_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(debounceId);
    };
  }, [
    backupKey,
    offlineTampered,
    offlineRuntimeTampered,
    classes,
    currentClass?.id,
    currentClassId,
    buildBackupSnapshot,
  ]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(STORAGE_KEY_THEME, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_AUTO_SPOTLIGHT,
        String(autoSpotlight || resumeAutoSpotlightOnBoard)
      );
    } catch {
      // ignore
    }
  }, [autoSpotlight, resumeAutoSpotlightOnBoard]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Periodic license & session expiration enforcement (offline DOM + clock watermark + online revalidation)
  useEffect(() => {
    if (isOfflineBundle) {
      if (!offlineLicense || offlineTampered) {
        setOfflineRuntimeTampered(true);
        return;
      }
      const wmKey = `ppt_offline_wm_${offlineLicense.bundleId}`;
      const checkOffline = () => {
        const env = readDomEnvelope();
        if (
          !env ||
          env.bundleId !== offlineLicense.bundleId ||
          env.username !== offlineLicense.username ||
          env.expiresAtSec * 1000 !== offlineLicense.expiresAt
        ) {
          setOfflineRuntimeTampered(true);
          return;
        }
        const now = Date.now();
        if (now > offlineLicense.expiresAt || now < offlineLicense.issuedAt - 120000) {
          setOfflineExpiredLock(true);
          return;
        }
        try {
          const prev = Number(localStorage.getItem(wmKey) || '0');
          if (prev > 0 && now + 120000 < prev) {
            setOfflineExpiredLock(true);
            return;
          }
          localStorage.setItem(wmKey, String(Math.max(prev, now)));
        } catch {
          // ignore
        }
      };
      checkOffline();
      const id = window.setInterval(checkOffline, 15000);
      return () => window.clearInterval(id);
    }

    if (!teacherSession) return;
    const checkLocalExpiry = () => {
      if (Date.now() > teacherSession.teacher.expiresAt) {
        setTeacherSession(null);
        setSessionExpiredNotice(true);
      }
    };
    const checkServerSession = async () => {
      try {
        const resp = await fetch('/api/teacher/me', {
          headers: { Authorization: `Bearer ${teacherSession.token}` },
        });
        if (!resp.ok) {
          setTeacherSession(null);
          setSessionExpiredNotice(true);
        }
      } catch {
        // tolerate transient network blip
      }
    };
    checkServerSession();
    const localId = window.setInterval(checkLocalExpiry, 15000);
    const serverId = window.setInterval(checkServerSession, 60000);

    return () => {
      window.clearInterval(localId);
      window.clearInterval(serverId);
    };
  }, [isOfflineBundle, offlineLicense, offlineTampered, teacherSession]);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'info' | 'danger' = 'success') => {
      setToast({ message, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 2400);
    },
    []
  );

  const triggerSpotlight = useCallback(
    (manual = false) => {
      const candidates = buildSpotlightCandidates(currentClass);
      if (candidates.length === 0) {
        if (manual) showToast(s.toasts.noSpotlightData, 'info');
        return;
      }
      const picked = candidates[spotlightCursorRef.current % candidates.length];
      spotlightCursorRef.current += 1;

      const ts = Date.now();
      setActiveSpotlight({ ...picked, timestamp: ts });
      if (manual) {
        soundEngine.playBroadcastSting();
      }
      if (spotlightHideTimerRef.current) {
        window.clearTimeout(spotlightHideTimerRef.current);
      }
      spotlightHideTimerRef.current = window.setTimeout(() => {
        setActiveSpotlight((prev) => (prev?.timestamp === ts ? null : prev));
      }, SPOTLIGHT_DURATION_MS);
    },
    [currentClass, s.toasts.noSpotlightData, showToast]
  );

  // Automatic Real-Match Periodic Spotlight
  useEffect(() => {
    if (!autoSpotlight || !currentClass || currentClass.students.length === 0 || anyModalOpen) {
      return;
    }

    const initialTimer = window.setTimeout(() => {
      triggerSpotlight(false);
    }, 8500);

    const cycleInterval = window.setInterval(() => {
      triggerSpotlight(false);
    }, SPOTLIGHT_INTERVAL_MS);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(cycleInterval);
    };
  }, [autoSpotlight, currentClass?.id, anyModalOpen, triggerSpotlight]);

  useEffect(() => {
    return () => {
      if (spotlightHideTimerRef.current) window.clearTimeout(spotlightHideTimerRef.current);
    };
  }, []);

  // Global TV Activity Countdown Tick
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          soundEngine.playTimerEnd();
          soundEngine.playWhistle();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const handleSelectTab = useCallback(
    (nextTab: TabId) => {
      setActiveTab(nextTab);
      const isFocusTab = nextTab === 'draw' || nextTab === 'match' || nextTab === 'studio';
      if (isFocusTab) {
        if (spotlightHideTimerRef.current) {
          window.clearTimeout(spotlightHideTimerRef.current);
          spotlightHideTimerRef.current = null;
        }
        setActiveSpotlight(null);
        if (autoSpotlight) {
          setResumeAutoSpotlightOnBoard(true);
          setAutoSpotlight(false);
        }
      } else if (nextTab === 'points' || nextTab === 'standings') {
        if (resumeAutoSpotlightOnBoard) {
          setAutoSpotlight(true);
          setResumeAutoSpotlightOnBoard(false);
        }
      }
    },
    [autoSpotlight, resumeAutoSpotlightOnBoard]
  );

  const handleToggleAutoSpotlight = useCallback(() => {
    setResumeAutoSpotlightOnBoard(false);
    setAutoSpotlight((v) => !v);
  }, []);

  const triggerOvertakeBanner = useCallback((evt: OvertakeEvent) => {
    setLastOvertake(evt);
    soundEngine.playOvertake();
    if (evt.newRank === 1) {
      launchCelebrationConfetti();
    }
    window.setTimeout(() => {
      setLastOvertake((prev) => (prev?.timestamp === evt.timestamp ? null : prev));
    }, 3800);
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    soundEngine.setMuted(next);
    setIsMuted(next);
  };

  const handleSelectClass = (classId: string) => {
    const target = classes.find((c) => c.id === classId);
    if (!target) return;
    if (target.password && target.id !== currentClass?.id) {
      setPasswordTargetClass(target);
      return;
    }
    setCurrentClassId(target.id);
    setMatchHomePreselect(null);
    setMatchAwayPreselect(null);
    setUndoAction(null);
    setLastOvertake(null);
    setActiveSpotlight(null);
    spotlightCursorRef.current = 0;
  };

  const handleCreateClass = (
    name: string,
    studentNames: string[],
    password: string | null
  ) => {
    const now = Date.now();
    const newStudents: Student[] = studentNames.map((sName, idx) =>
      hydrateStudent({ id: `${now}-${idx}`, name: sName, previousRank: idx + 1 }, idx)
    );
    const newClass: ClassRoom = {
      id: `${now}`,
      name,
      password,
      students: newStudents,
      createdAt: new Date().toISOString(),
      news: [
        {
          id: `${now}-init`,
          source: 'ضربة البداية',
          message: `فصل "${name}" بدأ بـ ${newStudents.length} طالب — بالتوفيق للجميع!`,
          enSource: 'Kickoff',
          enMessage: `Class "${name}" kicked off with ${newStudents.length} students!`,
          timestamp: new Date().toISOString(),
          classId: `${now}`,
          className: name,
          type: 'info',
        },
      ],
      matches: [],
    };
    setClasses((prev) => [newClass, ...prev]);
    setCurrentClassId(newClass.id);
    handleSelectTab('points');
    showToast(s.toasts.createdClass(name));
  };

  const handleCreateDemoClass = () => {
    const demo = createDemoClass();
    const uniqueId = `demo-${Date.now()}`;
    const cloned: ClassRoom = {
      ...demo,
      id: uniqueId,
      name: classes.some((c) => c.name === demo.name)
        ? `${demo.name} (${classes.length + 1})`
        : demo.name,
    };
    setClasses((prev) => [cloned, ...prev]);
    setCurrentClassId(cloned.id);
    handleSelectTab('points');
    showToast(s.toasts.loadedDemo);
  };

  const handleUpdatePoints = (
    studentId: string,
    category: EditableCategory,
    delta: number
  ) => {
    if (!currentClass) return;

    const oldSorted = sortStandings(currentClass.students);
    const prevRankMap = new Map<string, number>();
    oldSorted.forEach((st, idx) => prevRankMap.set(st.id, idx + 1));

    setUndoAction({
      description: 'edit',
      classId: currentClass.id,
      previousStudents: currentClass.students.map((st) => ({ ...st })),
    });

    const nextStudents = currentClass.students.map((st) => {
      const baseRank = prevRankMap.get(st.id) ?? st.previousRank;
      if (st.id !== studentId) return { ...st, previousRank: baseRank };
      const nextVal = Math.max(0, (st[category] || 0) + delta);
      const nextStudent = {
        ...st,
        previousRank: baseRank,
        [category]: nextVal,
        lastActivity: new Date().toISOString(),
      };
      nextStudent.points = calculateTotalPoints(nextStudent);
      return nextStudent;
    });

    const newSorted = sortStandings(nextStudents);
    const newRankMap = new Map<string, number>();
    newSorted.forEach((st, idx) => newRankMap.set(st.id, idx + 1));

    const target = nextStudents.find((st) => st.id === studentId);
    const oldRank = prevRankMap.get(studentId) || 1;
    const newRank = newRankMap.get(studentId) || 1;

    const generatedNews: NewsItem[] = [];
    const nowIso = new Date().toISOString();
    const newLeader = newSorted[0];
    const oldLeader = oldSorted[0];
    const leaderChanged = newLeader && oldLeader && newLeader.id !== oldLeader.id;

    const arCat = getCategoryLabel(category, 'ar');
    const enCat = getCategoryLabel(category, 'en');

    if (target && newRank < oldRank) {
      const passedNames = oldSorted
        .filter((other) => {
          const otherOld = prevRankMap.get(other.id) || 0;
          const otherNew = newRankMap.get(other.id) || 0;
          return other.id !== studentId && otherOld < oldRank && otherNew > newRank;
        })
        .map((other) => other.name);

      triggerOvertakeBanner({
        studentId: target.id,
        studentName: target.name,
        newRank,
        passedNames,
        timestamp: Date.now(),
      });

      const arMsg =
        newRank === 1
          ? `انقلاب في القمة! ${target.name} خطف المركز #1 برصيد ${target.points} نقطة!`
          : `طلعة عالمية! ${target.name} عدّى ${passedNames.join(' و ') || 'منافسه'} وبقى في المركز #${newRank} (${target.points} ن)!`;
      const enMsg =
        newRank === 1
          ? `New table leader! ${target.name} claims #1 with ${target.points} pts!`
          : `Big climb! ${target.name} passed ${passedNames.join(' & ') || 'rival'} to reach #${newRank} (${target.points} pts)!`;

      generatedNews.push({
        id: `news-${Date.now()}-ov`,
        source: newRank === 1 ? 'متصدر جديد!' : 'صعود في الجدول',
        message: arMsg,
        enSource: newRank === 1 ? 'New Leader!' : 'Rank Climb',
        enMessage: enMsg,
        timestamp: nowIso,
        classId: currentClass.id,
        className: currentClass.name,
        type: 'success',
      });
    } else {
      if (delta > 0) soundEngine.playPointUp();
      else soundEngine.playPointDown();

      if (target) {
        const runnerUp = newSorted[1];
        const gapToFirst = newLeader ? Math.max(0, newLeader.points - target.points) : 0;

        let arSource = 'تحديث مباشر';
        let arMsg = '';
        let enSource = 'Live Update';
        let enMsg = '';

        if (delta < 0 && leaderChanged && newLeader) {
          arSource = 'تغيير في القمة!';
          arMsg = `تراجع ${target.name} لـ ${target.points} نقطة — ${newLeader.name} بقى في الصدارة دلوقتي بـ ${newLeader.points} نقطة!`;
          enSource = 'Lead Change!';
          enMsg = `${target.name} dropped to ${target.points} pts — ${newLeader.name} now leads with ${newLeader.points} pts!`;
        } else if (delta < 0) {
          arSource = 'خصم نقاط';
          arMsg = `${target.name} نزل ${delta} في ${arCat} — رصيده دلوقتي ${target.points} نقطة في المركز #${newRank}.`;
          enSource = 'Deduction';
          enMsg = `${target.name} (${delta} in ${enCat}) now sits at ${target.points} pts in #${newRank}.`;
        } else if (newRank === 1) {
          const leadMargin = runnerUp ? target.points - runnerUp.points : 0;
          arSource = 'المتصدر';
          enSource = 'Class Leader';
          if (leadMargin === 0 && runnerUp) {
            arMsg = `القمة ولّعت! ${target.name} و${runnerUp.name} في المركز الأول برصيد ${target.points} نقطة!`;
            enMsg = `All tied up at the top! ${target.name} & ${runnerUp.name} share #1 on ${target.points} pts!`;
          } else {
            arMsg = `${target.name} بيوسّع الصدارة بـ +${delta} في ${arCat} — رصيده دلوقتي ${target.points} نقطة!`;
            enMsg = `${target.name} extends the lead with +${delta} in ${enCat} — now on ${target.points} pts!`;
          }
        } else if (gapToFirst <= 2) {
          arSource = 'مطاردة القمة';
          enSource = 'Title Chase';
          if (gapToFirst === 0) {
            arMsg = `نفس الرصيد! ${target.name} اتعادل مع المتصدر بـ ${target.points} نقطة بعد تألقه في ${arCat}!`;
            enMsg = `Level on points! ${target.name} matched the leader at ${target.points} pts in ${enCat}!`;
          } else {
            arMsg = `ضغط جامد على الأول! ${target.name} وصل لـ ${target.points} نقطة — فرق ${formatPointsCount(gapToFirst, 'ar', true)} بس!`;
            enMsg = `Closing in fast! ${target.name} reaches ${target.points} pts — only ${formatPointsCount(gapToFirst, 'en')} off #1!`;
          }
        } else if (delta >= 3) {
          arSource = 'ضربة معلم';
          arMsg = `عاش! ${target.name} خد +${delta} نقاط ورفع رصيده لـ ${target.points} نقطة (المركز #${newRank})!`;
          enSource = 'Big Surge';
          enMsg = `Huge boost! ${target.name} adds +${delta} pts to reach ${target.points} pts (#${newRank})!`;
        } else {
          arSource = 'ولّعت!';
          arMsg = `${target.name} زوّد +${delta} في ${arCat} — رصيده دلوقتي ${target.points} نقطة في المركز #${newRank}!`;
          enSource = 'Challenge Buzz';
          enMsg = `${target.name} scored +${delta} in ${enCat} — now at ${target.points} pts in #${newRank}!`;
        }

        generatedNews.push({
          id: `news-${Date.now()}-pt-${target.id}`,
          source: arSource,
          message: arMsg,
          enSource,
          enMessage: enMsg,
          timestamp: nowIso,
          classId: currentClass.id,
          className: currentClass.name,
          type: delta > 0 ? 'info' : 'warning',
        });
      }
    }

    setClasses((prev) =>
      prev.map((cls) => {
        if (cls.id !== currentClass.id) return cls;
        const existingNews = cls.news || [];
        let nextNews = existingNews;
        if (generatedNews.length > 0) {
          const newest = generatedNews[0];
          const prevTop = existingNews[0];
          const isSameStudentQuickEdit =
            prevTop &&
            prevTop.id.endsWith(`-pt-${studentId}`) &&
            newest.id.includes('-pt-') &&
            Date.now() - new Date(prevTop.timestamp).getTime() < 8000;

          nextNews = isSameStudentQuickEdit
            ? [newest, ...existingNews.slice(1)].slice(0, 60)
            : [newest, ...existingNews].slice(0, 60);
        }
        return {
          ...cls,
          students: nextStudents,
          news: nextNews,
        };
      })
    );
    setLastUpdateTick((t) => t + 1);
  };

  const handleQuickBonus = (studentId: string, amount: number) => {
    handleUpdatePoints(studentId, 'concentration', amount);
  };

  const handleUndo = () => {
    if (!undoAction) return;
    const restoredSorted = sortStandings(undoAction.previousStudents);
    const restoredLeader = restoredSorted[0];
    setClasses((prev) =>
      prev.map((cls) =>
        cls.id === undoAction.classId
          ? {
              ...cls,
              students: undoAction.previousStudents,
              news: restoredLeader
                ? [
                    {
                      id: `news-${Date.now()}-undo`,
                      source: 'رجوع',
                      message: `رجّعنا آخر خطوة — المتصدر دلوقتي ${restoredLeader.name} بـ ${restoredLeader.points} نقطة.`,
                      enSource: 'Undo',
                      enMessage: `Last edit undone — ${restoredLeader.name} leads with ${restoredLeader.points} pts.`,
                      timestamp: new Date().toISOString(),
                      classId: cls.id,
                      className: cls.name,
                      type: 'info' as const,
                    },
                    ...(cls.news || []).slice(1),
                  ].slice(0, 60)
                : (cls.news || []).slice(1),
            }
          : cls
      )
    );
    setUndoAction(null);
    setLastOvertake(null);
    setLastUpdateTick((t) => t + 1);
    soundEngine.playPointDown();
    showToast(s.toasts.undone, 'info');
  };

  const handleAddStudents = (names: string[]) => {
    if (!currentClass) return;
    const base = Date.now();
    const additions = names.map((n, idx) =>
      hydrateStudent(
        {
          id: `${base}-${idx}`,
          name: n,
          previousRank: currentClass.students.length + idx + 1,
        },
        currentClass.students.length + idx
      )
    );
    setClasses((prev) =>
      prev.map((cls) =>
        cls.id === currentClass.id
          ? {
              ...cls,
              students: [...cls.students, ...additions],
              news: [
                {
                  id: `news-${base}-add`,
                  source: 'صفقات جديدة',
                  message: `${additions.map((a) => a.name).join(' و ')} انضموا لقائمة ${cls.name}.`,
                  enSource: 'New Signings',
                  enMessage: `${additions.map((a) => a.name).join(', ')} joined ${cls.name}.`,
                  timestamp: new Date().toISOString(),
                  classId: cls.id,
                  className: cls.name,
                  type: 'info' as const,
                },
                ...(cls.news || []),
              ].slice(0, 60),
            }
          : cls
      )
    );
    setLastUpdateTick((t) => t + 1);
    showToast(s.toasts.addedStudents(additions.length));
  };

  const handleEditStudentName = (studentId: string, newName: string) => {
    if (!currentClass) return;
    setClasses((prev) =>
      prev.map((cls) =>
        cls.id === currentClass.id
          ? {
              ...cls,
              students: cls.students.map((st) =>
                st.id === studentId ? { ...st, name: newName } : st
              ),
            }
          : cls
      )
    );
    showToast(s.toasts.updated);
  };

  const handleDeleteStudent = (studentId: string) => {
    if (!currentClass) return;
    setUndoAction({
      description: 'delete',
      classId: currentClass.id,
      previousStudents: currentClass.students.map((st) => ({ ...st })),
    });
    setClasses((prev) =>
      prev.map((cls) =>
        cls.id === currentClass.id
          ? { ...cls, students: cls.students.filter((st) => st.id !== studentId) }
          : cls
      )
    );
    setLastUpdateTick((t) => t + 1);
    showToast(s.toasts.deleted, 'info');
  };

  const handleMoveStudent = (studentId: string, fromClassId: string, toClassId: string) => {
    if (!studentId || !fromClassId || !toClassId || fromClassId === toClassId) return;
    const sourceClass = classes.find((c) => c.id === fromClassId);
    const targetClass = classes.find((c) => c.id === toClassId);
    if (!sourceClass || !targetClass) return;

    const student = sourceClass.students.find((st) => st.id === studentId);
    if (!student) return;

    const nowIso = new Date().toISOString();
    const baseTs = Date.now();
    const movedStudent: Student = {
      ...student,
      previousRank: null,
      lastActivity: nowIso,
    };

    const leaveNews: NewsItem = {
      id: `news-${baseTs}-mv-out`,
      source: 'انتقال طالب',
      message: `تم نقل ${student.name} من ${sourceClass.name} إلى ${targetClass.name}.`,
      enSource: 'Class Transfer',
      enMessage: `${student.name} transferred from ${sourceClass.name} to ${targetClass.name}.`,
      timestamp: nowIso,
      classId: sourceClass.id,
      className: sourceClass.name,
      type: 'info',
    };

    const joinNews: NewsItem = {
      id: `news-${baseTs}-mv-in`,
      source: 'انضمام جديد',
      message: `انضم ${student.name} من ${sourceClass.name} برصيد ${student.points} نقطة!`,
      enSource: 'New Transfer',
      enMessage: `${student.name} joined from ${sourceClass.name} with ${student.points} pts!`,
      timestamp: nowIso,
      classId: targetClass.id,
      className: targetClass.name,
      type: 'success',
    };

    setClasses((prev) =>
      prev.map((cls) => {
        if (cls.id === fromClassId) {
          return {
            ...cls,
            students: cls.students.filter((st) => st.id !== studentId),
            news: [leaveNews, ...(cls.news || [])].slice(0, 60),
          };
        }
        if (cls.id === toClassId) {
          const alreadyExists = cls.students.some((st) => st.id === studentId);
          return {
            ...cls,
            students: alreadyExists ? cls.students : [...cls.students, movedStudent],
            news: [joinNews, ...(cls.news || [])].slice(0, 60),
          };
        }
        return cls;
      })
    );

    if (fromClassId === currentClass?.id) {
      if (matchHomePreselect === studentId) setMatchHomePreselect(null);
      if (matchAwayPreselect === studentId) setMatchAwayPreselect(null);
    }

    soundEngine.playPointUp();
    setLastUpdateTick((t) => t + 1);
    showToast(s.toasts.movedStudent(student.name, targetClass.name));
  };

  const handleCompleteMatch = (payload: {
    mode: '1v1' | 'teams';
    title: string;
    homeIds: string[];
    awayIds: string[];
    homeName: string;
    awayName: string;
    homeScore: number;
    awayScore: number;
    pointsAwarded: number;
  }) => {
    if (!currentClass) return;

    setUndoAction({
      description: 'match',
      classId: currentClass.id,
      previousStudents: currentClass.students.map((st) => ({ ...st })),
    });

    const winnerSide: MatchRecord['winnerSide'] =
      payload.homeScore > payload.awayScore
        ? 'home'
        : payload.awayScore > payload.homeScore
        ? 'away'
        : 'draw';

    const matchRecord: MatchRecord = {
      id: `match-${Date.now()}`,
      timestamp: new Date().toISOString(),
      mode: payload.mode,
      title: payload.title,
      homeName: payload.homeName,
      awayName: payload.awayName,
      homeScore: payload.homeScore,
      awayScore: payload.awayScore,
      pointsAwarded: payload.pointsAwarded,
      winnerSide,
    };

    const currentSorted = sortStandings(currentClass.students);
    const prevRankMap = new Map<string, number>();
    const prevPointsMap = new Map<string, number>();
    currentSorted.forEach((st, idx) => {
      prevRankMap.set(st.id, idx + 1);
      prevPointsMap.set(st.id, st.points);
    });

    const winnerName =
      winnerSide === 'home' ? payload.homeName : winnerSide === 'away' ? payload.awayName : '';
    const matchNews: NewsItem =
      winnerSide === 'draw'
        ? {
            id: `news-${Date.now()}-m`,
            source: 'نتيجة المسابقة',
            message: `${payload.homeName} و${payload.awayName} اتعادلوا ${payload.homeScore} - ${payload.awayScore}.`,
            enSource: 'Challenge Result',
            enMessage: `${payload.homeName} & ${payload.awayName} drew ${payload.homeScore} - ${payload.awayScore}.`,
            timestamp: new Date().toISOString(),
            classId: currentClass.id,
            className: currentClass.name,
            type: 'info',
          }
        : {
            id: `news-${Date.now()}-m`,
            source: 'نتيجة المسابقة',
            message: `فوز ${winnerName} بنتيجة ${payload.homeScore} - ${payload.awayScore} (+${payload.pointsAwarded} نقاط)!`,
            enSource: 'Challenge Result',
            enMessage: `${winnerName} won ${payload.homeScore} - ${payload.awayScore} (+${payload.pointsAwarded} pts)!`,
            timestamp: new Date().toISOString(),
            classId: currentClass.id,
            className: currentClass.name,
            type: 'warning',
          };

    const updatedStudents = currentClass.students.map((st) => {
      const isHome = payload.homeIds.includes(st.id);
      const isAway = payload.awayIds.includes(st.id);
      const baseRank = prevRankMap.get(st.id) ?? st.previousRank;
      if (!isHome && !isAway) return { ...st, previousRank: baseRank };

      let outcome: MatchOutcome = 'D';
      let bonus = 0;
      if (winnerSide === 'home') {
        outcome = isHome ? 'W' : 'L';
        bonus = isHome ? payload.pointsAwarded : 0;
      } else if (winnerSide === 'away') {
        outcome = isAway ? 'W' : 'L';
        bonus = isAway ? payload.pointsAwarded : 0;
      }

      const nextStudent: Student = {
        ...st,
        previousRank: baseRank,
        competitionPoints: (st.competitionPoints || 0) + bonus,
        matchesPlayed: (st.matchesPlayed || 0) + 1,
        wins: (st.wins || 0) + (outcome === 'W' ? 1 : 0),
        draws: (st.draws || 0) + (outcome === 'D' ? 1 : 0),
        losses: (st.losses || 0) + (outcome === 'L' ? 1 : 0),
        goalsFor: (st.goalsFor || 0) + (isHome ? payload.homeScore : payload.awayScore),
        goalsAgainst: (st.goalsAgainst || 0) + (isHome ? payload.awayScore : payload.homeScore),
        form: [...(st.form || []), outcome].slice(-5),
        lastActivity: new Date().toISOString(),
      };
      nextStudent.points = calculateTotalPoints(nextStudent);
      return nextStudent;
    });

    const newSorted = sortStandings(updatedStudents);
    const newRankMap = new Map<string, number>();
    newSorted.forEach((st, idx) => newRankMap.set(st.id, idx + 1));

    const changes: Record<string, StudentProgressDelta> = {};
    updatedStudents.forEach((st) => {
      const isHome = payload.homeIds.includes(st.id);
      const isAway = payload.awayIds.includes(st.id);
      if (!isHome && !isAway) return;
      const oldPoints = prevPointsMap.get(st.id) ?? st.points;
      changes[st.id] = {
        studentId: st.id,
        name: st.name,
        side: isHome ? 'home' : 'away',
        oldRank: prevRankMap.get(st.id) ?? 1,
        newRank: newRankMap.get(st.id) ?? 1,
        oldPoints,
        newPoints: st.points,
        pointsDelta: st.points - oldPoints,
      };
    });

    setClasses((prev) =>
      prev.map((cls) => {
        if (cls.id !== currentClass.id) return cls;
        return {
          ...cls,
          students: updatedStudents,
          matches: [matchRecord, ...(cls.matches || [])].slice(0, 30),
          news: [matchNews, ...(cls.news || [])].slice(0, 60),
        };
      })
    );

    setLastCompetitionImpact({
      id: matchRecord.id,
      timestamp: Date.now(),
      mode: payload.mode,
      homeName: payload.homeName,
      awayName: payload.awayName,
      homeScore: payload.homeScore,
      awayScore: payload.awayScore,
      winnerSide,
      winnerName,
      pointsAwarded: payload.pointsAwarded,
      changes,
    });

    setLastUpdateTick((t) => t + 1);
    if (winnerSide === 'draw') {
      showToast(s.toasts.matchDraw, 'info');
    } else {
      showToast(s.toasts.matchWin(winnerName, payload.pointsAwarded));
    }

    handleSelectTab('standings');
  };

  const handleSendToMatch = (studentId: string, side: 'home' | 'away') => {
    const classStudents = currentClass?.students || [];
    if (side === 'home') {
      setMatchHomePreselect(studentId);
      const validAway =
        matchAwayPreselect &&
        matchAwayPreselect !== studentId &&
        classStudents.some((st) => st.id === matchAwayPreselect)
          ? matchAwayPreselect
          : classStudents.find((st) => st.id !== studentId)?.id || null;
      setMatchAwayPreselect(validAway);
    } else {
      setMatchAwayPreselect(studentId);
      const validHome =
        matchHomePreselect &&
        matchHomePreselect !== studentId &&
        classStudents.some((st) => st.id === matchHomePreselect)
          ? matchHomePreselect
          : classStudents.find((st) => st.id !== studentId)?.id || null;
      setMatchHomePreselect(validHome);
    }
    setMatchPreselectNonce((n) => n + 1);
    handleSelectTab('match');
  };

  const handleEditClass = (newName: string, newPassword?: string) => {
    if (!currentClass) return;
    setClasses((prev) =>
      prev.map((cls) =>
        cls.id === currentClass.id
          ? {
              ...cls,
              name: newName,
              password: newPassword !== undefined ? newPassword : cls.password,
            }
          : cls
      )
    );
    showToast(s.toasts.updated);
  };

  const handleDeleteClass = (classId: string) => {
    setClasses((prev) => prev.filter((c) => c.id !== classId));
    if (currentClassId === classId) setCurrentClassId(null);
    showToast(s.toasts.deleted, 'info');
  };

  const downloadBackupJson = useCallback(
    (showSavedToast = true) => {
      const payload = buildBackupSnapshot(classes, currentClass?.id || currentClassId);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safeUser =
        (offlineLicense?.username || teacherSession?.teacher?.username || 'teacher')
          .replace(/[^a-zA-Z0-9_-]/g, '_') || 'teacher';
      a.download = `ClassArena_${safeUser}_Backup.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      if (showSavedToast) {
        showToast(s.toasts.exported);
      }
    },
    [
      buildBackupSnapshot,
      classes,
      currentClass?.id,
      currentClassId,
      offlineLicense?.username,
      teacherSession?.teacher?.username,
      showToast,
      s.toasts.exported,
    ]
  );

  const handleExportJson = () => {
    downloadBackupJson(true);
  };

  const getSuggestedBackupFilename = () => {
    const safeUser =
      (offlineLicense?.username || teacherSession?.teacher?.username || 'teacher')
        .replace(/[^a-zA-Z0-9_-]/g, '_') || 'teacher';
    return `ClassArena_${safeUser}_Backup.json`;
  };

  const markJustSaved = () => {
    setJustSavedWorkspace(true);
    if (savedIndicatorTimerRef.current) {
      window.clearTimeout(savedIndicatorTimerRef.current);
    }
    savedIndicatorTimerRef.current = window.setTimeout(() => {
      setJustSavedWorkspace(false);
    }, 1800);
  };

  const handlePickFolderOrFile = async () => {
    if (!backupKey) return;
    const snap = buildBackupSnapshot(classes, currentClass?.id || currentClassId);
    const { handle, blockedByOrigin } = await pickBackupDirectoryFileHandle(
      backupKey,
      getSuggestedBackupFilename()
    );
    if (handle) {
      backupHandleRef.current = handle;
      const res = await persistOfflineSnapshotSilently(
        backupKey,
        snap,
        handle,
        true,
        sameFolderBridgeRef.current || serverSyncRef.current
      );
      setBackupFileLinked(res.wroteDisk);
      if (res.wroteDisk) {
        setBackupMode('handle');
        setLastDiskSaveAt(Date.now());
      }
      markJustSaved();
      showToast(s.toasts.backupSaved);
      setIsBackupCenterOpen(false);
    } else if (blockedByOrigin) {
      downloadBackupJson(true);
      markJustSaved();
    }
  };

  const handleResumeHandlePermission = async () => {
    if (!backupKey || !backupHandleRef.current) return;
    const snap = buildBackupSnapshot(classes, currentClass?.id || currentClassId);
    const res = await persistOfflineSnapshotSilently(
      backupKey,
      snap,
      backupHandleRef.current,
      true,
      sameFolderBridgeRef.current || serverSyncRef.current
    );
    if (res.wroteDisk) {
      setBackupFileLinked(true);
      setBackupMode('handle');
      setLastDiskSaveAt(Date.now());
      markJustSaved();
      showToast(s.toasts.backupSaved);
      setIsBackupCenterOpen(false);
    }
  };

  const handleLinkOfflineBackup = async () => {
    if (!backupKey) return;
    if (backupMode === 'needs-permission' && backupHandleRef.current) {
      await handleResumeHandlePermission();
      return;
    }
    if (sameFolderBridgeRef.current) {
      const snap = buildBackupSnapshot(classes, currentClass?.id || currentClassId);
      const res = await persistOfflineSnapshotSilently(
        backupKey,
        snap,
        backupHandleRef.current,
        false,
        true
      );
      if (res.wroteDisk) setLastDiskSaveAt(Date.now());
      markJustSaved();
    }
    setIsBackupCenterOpen(true);
  };

  const handleManualSaveWorkspace = async () => {
    const resolvedActiveId = currentClass?.id || currentClassId || classes[0]?.id || null;
    try {
      localStorage.setItem(classesStorageKey, JSON.stringify(classes));
      if (resolvedActiveId) {
        localStorage.setItem(activeIdStorageKey, resolvedActiveId);
      }
      if (backupKey) markLocalSnapshotUpdatedAt(backupKey);
    } catch {
      // ignore
    }

    if (!backupKey) {
      downloadBackupJson(false);
      markJustSaved();
      showToast(s.toasts.backupSaved);
      return;
    }

    const snap = buildBackupSnapshot(classes, resolvedActiveId);

    // 1) If same-folder bridge (START_OFFLINE.bat) is active, save straight into that folder!
    if (sameFolderBridgeRef.current) {
      const res = await persistOfflineSnapshotSilently(
        backupKey,
        snap,
        backupHandleRef.current,
        false,
        true
      );
      if (res.wroteDisk) {
        setBackupFileLinked(true);
        setBackupMode('same-folder');
        setLastDiskSaveAt(Date.now());
        markJustSaved();
        showToast(s.toasts.backupSaved);
        return;
      }
    }

    // 2) If a disk backup handle exists, write (requesting permission if needed)
    if (backupHandleRef.current) {
      const res = await persistOfflineSnapshotSilently(
        backupKey,
        snap,
        backupHandleRef.current,
        true,
        serverSyncRef.current
      );
      if (res.wroteDisk) {
        setBackupFileLinked(true);
        setBackupMode('handle');
        setLastDiskSaveAt(Date.now());
        markJustSaved();
        showToast(s.toasts.backupSaved);
        return;
      }
    }

    // 3) Prompt picker once (when supported over http/https) or save + download
    const { handle, blockedByOrigin } = await pickAndSaveBackupHandle(
      backupKey,
      getSuggestedBackupFilename()
    );
    if (handle) {
      backupHandleRef.current = handle;
      const res = await persistOfflineSnapshotSilently(
        backupKey,
        snap,
        handle,
        true,
        serverSyncRef.current
      );
      setBackupFileLinked(res.wroteDisk);
      if (res.wroteDisk) {
        setBackupMode('handle');
        setLastDiskSaveAt(Date.now());
      }
      markJustSaved();
      showToast(s.toasts.backupSaved);
      return;
    }

    if (blockedByOrigin) {
      await persistOfflineSnapshotSilently(
        backupKey,
        snap,
        null,
        false,
        serverSyncRef.current
      );
      downloadBackupJson(false);
      markJustSaved();
      showToast(s.toasts.backupSaved);
      return;
    }

    // User closed the save dialog without picking a file — still persisted in browser storage
    await persistOfflineSnapshotSilently(
      backupKey,
      snap,
      null,
      false,
      serverSyncRef.current
    );
    markJustSaved();
    showToast(s.toasts.backupSavedBrowserOnly, 'info');
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ''));
        const rawList = Array.isArray(parsed)
          ? parsed
          : parsed && typeof parsed === 'object' && Array.isArray(parsed.classes)
          ? parsed.classes
          : null;
        if (!rawList) {
          showToast(s.toasts.invalidFile, 'danger');
          return;
        }
        const hydrated = rawList.map((c: Partial<ClassRoom>, idx: number) => hydrateClass(c, idx));
        setClasses(hydrated);
        if (parsed && typeof parsed === 'object' && typeof parsed.activeClassId === 'string') {
          setCurrentClassId(parsed.activeClassId);
        } else if (hydrated.length > 0) {
          setCurrentClassId(hydrated[0].id);
        }
        showToast(s.toasts.importedClasses(hydrated.length));
      } catch {
        showToast(s.toasts.readFileError, 'danger');
      }
    };
    reader.readAsText(file);
  };

  const handleClearNews = () => {
    if (!currentClass) return;
    setClasses((prev) =>
      prev.map((cls) => (cls.id === currentClass.id ? { ...cls, news: [] } : cls))
    );
    showToast(s.toasts.clearedNews, 'info');
  };

  if (isOfflineBundle && (!offlineLicense || offlineTampered || offlineRuntimeTampered || offlineExpiredLock)) {
    const isTamperState = !offlineLicense || offlineTampered || offlineRuntimeTampered;
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#07020c] text-white p-6">
        <div className="w-full max-w-md rounded-2xl bg-[#13051e] border-2 border-[#ff2882] p-8 text-center space-y-5 shadow-[0_28px_90px_rgba(0,0,0,0.85)]">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#ff2882]/15 border border-[#ff2882]/50 flex items-center justify-center text-[#ff2882]">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            {isTamperState ? s.auth.offlineTamperedTitle : s.auth.sessionExpiredTitle}
          </h1>
          <p className="text-sm font-semibold text-white/75 leading-relaxed">
            {isTamperState ? s.auth.offlineTamperedMessage : s.auth.sessionExpiredMessage}
          </p>
          <div className="pt-2 flex justify-center">
            <img
              src={offlineLicense?.pptLogoSrc || PPT_LOGO_URL}
              alt={s.footer.producedBy}
              className="h-8 w-auto max-w-[90px] object-contain logo-on-dark"
            />
          </div>
        </div>
      </div>
    );
  }

  if (!isOfflineBundle && !teacherSession) {
    return (
      <>
        <TeacherLoginGate
          lang={lang}
          onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          initialExpiredNotice={sessionExpiredNotice}
          onLoginSuccess={(session) => {
            setSessionExpiredNotice(false);
            setTeacherSession(session);
          }}
        />
        <SplashIntro
          isVisible={showSplash}
          onFinish={() => setShowSplash(false)}
          lang={lang}
        />
      </>
    );
  }

  const activeTeacherBadge = offlineLicense
    ? {
        fullName: offlineLicense.fullName,
        expiresAt: offlineLicense.expiresAt,
        isOffline: true,
      }
    : teacherSession
    ? {
        fullName: teacherSession.teacher.fullName,
        expiresAt: teacherSession.teacher.expiresAt,
        isOffline: false,
        onLogout: () => {
          setTeacherSession(null);
          setSessionExpiredNotice(false);
        },
      }
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        lang={lang}
        appLogoSrc={offlineLicense?.appLogoSrc}
      />

      <WorkspaceToolbar
        classes={classes}
        currentClass={currentClass}
        onSelectClass={handleSelectClass}
        onCreateClassClick={() => setIsCreateClassOpen(true)}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        undoAction={undoAction}
        onUndo={handleUndo}
        onOpenHelp={() => setIsHelpOpen(true)}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
        autoSpotlight={autoSpotlight}
        onToggleAutoSpotlight={handleToggleAutoSpotlight}
        onTriggerSpotlight={() => triggerSpotlight(true)}
        timerViewMode={timerViewMode}
        timerRunning={timerRunning}
        timerSecondsLeft={timerSecondsLeft}
        onOpenTimer={() =>
          setTimerViewMode((m) => (m === 'closed' ? 'fullscreen' : m === 'corner' ? 'fullscreen' : 'closed'))
        }
        teacherBadge={activeTeacherBadge}
        onSaveWorkspace={handleManualSaveWorkspace}
        justSaved={justSavedWorkspace}
        offlineBackup={
          backupKey
            ? {
                linked: backupFileLinked,
                mode: backupMode,
                onLinkOrExport: handleLinkOfflineBackup,
              }
            : null
        }
      />

      <NewsTicker
        currentClass={currentClass}
        lastUpdateTick={lastUpdateTick}
        onClearNews={handleClearNews}
        lang={lang}
      />

      <main className="flex-1 w-full px-4 sm:px-8 py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'points' && (
              <PointsBoard
                currentClass={currentClass}
                classes={classes}
                lastOvertake={lastOvertake}
                onUpdatePoints={handleUpdatePoints}
                onQuickBonus={handleQuickBonus}
                onAddStudentClick={() => setIsAddStudentsOpen(true)}
                onEditStudentClick={(student) => setEditingStudent(student)}
                onDeleteStudent={handleDeleteStudent}
                onMoveStudent={handleMoveStudent}
                onCreateDemoClass={handleCreateDemoClass}
                onCreateClassClick={() => setIsCreateClassOpen(true)}
                onImportJson={handleImportJson}
                lang={lang}
              />
            )}

            {activeTab === 'standings' && (
              <StandingsTable
                currentClass={currentClass}
                onUpdatePoints={handleUpdatePoints}
                onSendToMatch={handleSendToMatch}
                competitionImpact={lastCompetitionImpact}
                onDismissImpact={() => setLastCompetitionImpact(null)}
                lang={lang}
              />
            )}

            {activeTab === 'match' && (
              <LiveMatchArena
                currentClass={currentClass}
                preselectedHomeId={matchHomePreselect}
                preselectedAwayId={matchAwayPreselect}
                preselectNonce={matchPreselectNonce}
                onChangeMatchPlayers={(nextHome, nextAway) => {
                  setMatchHomePreselect(nextHome || null);
                  setMatchAwayPreselect(nextAway || null);
                }}
                onCompleteMatch={handleCompleteMatch}
                lang={lang}
              />
            )}

            {activeTab === 'draw' && (
              <RandomDrawStage
                currentClass={currentClass}
                onAwardStudent={(studentId, cat, amount) => {
                  handleUpdatePoints(studentId, cat, amount);
                  showToast(`+${amount}`);
                }}
                onSendToMatch={handleSendToMatch}
                lang={lang}
              />
            )}

            {activeTab === 'studio' && (
              <NewsAndClassesView
                classes={classes}
                currentClass={currentClass}
                onSelectClass={handleSelectClass}
                onCreateClassClick={() => setIsCreateClassOpen(true)}
                onEditCurrentClassClick={() => setIsEditClassOpen(true)}
                onDeleteClass={handleDeleteClass}
                onMoveStudent={handleMoveStudent}
                onCreateDemoClass={handleCreateDemoClass}
                onExportJson={handleExportJson}
                onImportJson={handleImportJson}
                lang={lang}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="w-full border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 px-4 sm:px-8 py-3.5">
        <div className="w-full flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5 font-display font-bold text-[var(--text-primary)]">
            <img
              src={offlineLicense?.pptLogoSrc || PPT_LOGO_URL}
              alt={s.footer.producedBy}
              referrerPolicy="no-referrer"
              className="h-7 w-auto max-w-[80px] object-contain logo-adaptive shrink-0"
            />
            <span>{s.footer.producedBy}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="https://www.facebook.com/pptco/"
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-3 rounded-md bg-[#1877f2] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
            >
              <span>{s.footer.facebookLabel}</span>
            </a>
            <a
              href="https://wa.me/201021322693"
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-3 rounded-md bg-[#25D366] text-[#072613] text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
            >
              <span>{s.footer.whatsappLabel}:</span>
              <span dir="ltr" className="font-mono-nums font-black">
                01021322693
              </span>
            </a>
          </div>
        </div>
      </footer>

      {/* Animated TV Broadcast Startup Intro */}
      <SplashIntro
        isVisible={showSplash}
        onFinish={() => setShowSplash(false)}
        lang={lang}
        appLogoSrc={offlineLicense?.appLogoSrc}
        pptLogoSrc={offlineLicense?.pptLogoSrc}
      />

      {/* Global TV Broadcast Activity Timer Overlay */}
      <ActivityTimerOverlay
        viewMode={timerViewMode}
        onChangeViewMode={setTimerViewMode}
        totalSeconds={timerTotalSeconds}
        secondsLeft={timerSecondsLeft}
        isRunning={timerRunning}
        label={timerLabel}
        onChangeLabel={setTimerLabel}
        onSelectPreset={(sec) => {
          setTimerRunning(false);
          setTimerTotalSeconds(sec);
          setTimerSecondsLeft(sec);
        }}
        onAdjustDuration={(deltaSec) => {
          setTimerSecondsLeft((prev) => {
            const next = Math.max(0, prev + deltaSec);
            if (!timerRunning && deltaSec > 0 && next > timerTotalSeconds) {
              setTimerTotalSeconds(next);
            }
            return next;
          });
        }}
        onToggleRunning={() => {
          if (!timerRunning && timerSecondsLeft === 0) {
            setTimerSecondsLeft(timerTotalSeconds);
          }
          if (!timerRunning) soundEngine.playWhistle();
          setTimerRunning((r) => !r);
        }}
        onReset={() => {
          setTimerRunning(false);
          setTimerSecondsLeft(timerTotalSeconds);
        }}
        lang={lang}
        appLogoSrc={offlineLicense?.appLogoSrc}
      />

      {/* TV Broadcast Spotlight Overlay */}
      <BroadcastSpotlight
        spotlight={activeSpotlight}
        lang={lang}
        durationMs={SPOTLIGHT_DURATION_MS}
        autoSpotlight={autoSpotlight}
        onToggleAutoSpotlight={handleToggleAutoSpotlight}
        onDismiss={() => setActiveSpotlight(null)}
        onNextSpotlight={() => triggerSpotlight(true)}
      />

      <CreateClassModal
        isOpen={isCreateClassOpen}
        onClose={() => setIsCreateClassOpen(false)}
        onCreate={handleCreateClass}
        lang={lang}
      />

      <AddStudentsModal
        isOpen={isAddStudentsOpen}
        onClose={() => setIsAddStudentsOpen(false)}
        onAdd={handleAddStudents}
        lang={lang}
      />

      <EditStudentModal
        student={editingStudent}
        onClose={() => setEditingStudent(null)}
        onSave={handleEditStudentName}
        lang={lang}
      />

      <EditClassModal
        classroom={currentClass}
        isOpen={isEditClassOpen}
        onClose={() => setIsEditClassOpen(false)}
        onSave={handleEditClass}
        lang={lang}
      />

      <PasswordPromptModal
        classroom={passwordTargetClass}
        onClose={() => setPasswordTargetClass(null)}
        onUnlock={(id) => {
          setCurrentClassId(id);
          showToast(s.toasts.unlockedClass);
        }}
        lang={lang}
      />

      <HelpModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        lang={lang}
        pptLogoSrc={offlineLicense?.pptLogoSrc}
      />

      <BackupCenterModal
        isOpen={isBackupCenterOpen}
        onClose={() => setIsBackupCenterOpen(false)}
        lang={lang}
        mode={backupMode}
        backupFilename={getSuggestedBackupFilename()}
        lastSavedAt={lastDiskSaveAt}
        isOfflineBundle={isOfflineBundle}
        canPickDirectory={canPickBackupFile()}
        onDownloadLauncher={() => {
          downloadWindowsLauncherBat();
          showToast(s.toasts.launcherDownloaded, 'info');
        }}
        onPickFolderOrFile={handlePickFolderOrFile}
        onResumePermission={handleResumeHandlePermission}
        onSaveNow={async () => {
          await handleManualSaveWorkspace();
          setIsBackupCenterOpen(false);
        }}
        onExportJson={() => {
          handleExportJson();
          setIsBackupCenterOpen(false);
        }}
        onImportJson={handleImportJson}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-20 end-5 z-50 px-5 py-2.5 rounded-xl font-bold text-sm shadow-xl ${
            toast.tone === 'danger'
              ? 'bg-[var(--epl-crimson)] text-white'
              : toast.tone === 'info'
              ? 'bg-[#37003c] text-white'
              : 'bg-[var(--epl-emerald)] text-[#14061f]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
