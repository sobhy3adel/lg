import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Dices,
  Flag,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Trophy,
  Tv,
  Users,
  X,
} from 'lucide-react';
import { ClassRoom, Language, Student } from '../types/league';
import { CLUB_PALETTES } from '../utils/leagueHelpers';
import { getStrings } from '../utils/i18n';
import { soundEngine } from '../utils/sound';
import { launchCelebrationConfetti } from '../utils/confetti';
import { ClubCrest } from './ClubCrest';

interface CompleteChallengePayload {
  mode: '1v1' | 'teams';
  title: string;
  homeIds: string[];
  awayIds: string[];
  homeName: string;
  awayName: string;
  homeScore: number;
  awayScore: number;
  pointsAwarded: number;
}

interface LiveMatchArenaProps {
  currentClass: ClassRoom | null;
  preselectedHomeId: string | null;
  preselectedAwayId: string | null;
  preselectNonce?: number;
  onChangeMatchPlayers?: (homeId: string, awayId: string) => void;
  onCompleteMatch: (payload: CompleteChallengePayload) => void;
  lang: Language;
}

const LINEUPS_INTRO_MS = 6500;
const WINNER_REVEAL_AUTO_MS = 4000;

function resolveDistinctPair(
  students: Student[],
  desiredHome: string | null | undefined,
  desiredAway: string | null | undefined
): [string, string] {
  if (students.length < 2) return ['', ''];
  const home =
    desiredHome && students.some((st) => st.id === desiredHome) ? desiredHome : students[0].id;
  const away =
    desiredAway && desiredAway !== home && students.some((st) => st.id === desiredAway)
      ? desiredAway
      : students.find((st) => st.id !== home)?.id || '';
  return [home, away];
}

export const LiveMatchArena: React.FC<LiveMatchArenaProps> = ({
  currentClass,
  preselectedHomeId,
  preselectedAwayId,
  preselectNonce = 0,
  onChangeMatchPlayers,
  onCompleteMatch,
  lang,
}) => {
  const s = getStrings(lang);
  const students = currentClass?.students || [];
  const [initialHome, initialAway] = resolveDistinctPair(
    students,
    preselectedHomeId,
    preselectedAwayId
  );

  const [mode, setMode] = useState<'1v1' | 'teams'>('1v1');
  const [homeId, setHomeId] = useState<string>(initialHome);
  const [awayId, setAwayId] = useState<string>(initialAway);
  const [homeTeamIds, setHomeTeamIds] = useState<string[]>(() => {
    const mid = Math.ceil(students.length / 2);
    return students.slice(0, mid).map((st) => st.id);
  });
  const [awayTeamIds, setAwayTeamIds] = useState<string[]>(() => {
    const mid = Math.ceil(students.length / 2);
    return students.slice(mid).map((st) => st.id);
  });
  const [homeTeamName, setHomeTeamName] = useState('Team A');
  const [awayTeamName, setAwayTeamName] = useState('Team B');

  const [homeScore, setHomeScore] = useState(0);
  const [awayScore, setAwayScore] = useState(0);
  const [pointsAwarded, setPointsAwarded] = useState(5);
  const [goalOverlay, setGoalOverlay] = useState<{
    name: string;
    side: 'home' | 'away';
    homeScoreAfter: number;
    awayScoreAfter: number;
    ts: number;
  } | null>(null);
  const goalTimerRef = useRef<number | null>(null);

  const [lineupsIntroTs, setLineupsIntroTs] = useState<number | null>(null);
  const lineupsTimerRef = useRef<number | null>(null);

  // Interactive Winner Announcement Overlay before transitioning to Standings
  const [winnerReveal, setWinnerReveal] = useState<{
    payload: CompleteChallengePayload;
    winnerSide: 'home' | 'away' | 'draw';
    winnerName: string;
    ts: number;
  } | null>(null);
  const winnerAutoTimerRef = useRef<number | null>(null);

  // Inline Spin Wheel Player Picker state
  const [wheelPickerSide, setWheelPickerSide] = useState<'home' | 'away' | null>(null);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [wheelIsSpinning, setWheelIsSpinning] = useState(false);
  const [wheelWinnerId, setWheelWinnerId] = useState<string | null>(null);
  const wheelSpinTimerRef = useRef<number | null>(null);
  const wheelTickTimerRef = useRef<number | null>(null);
  const wheelKickTimerRef = useRef<number | null>(null);

  const [timerPreset, setTimerPreset] = useState(60);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Sync when preselected players arrive from Wheel / Standings
  useEffect(() => {
    if (students.length < 2) {
      setHomeId('');
      setAwayId('');
      return;
    }
    const [nextHome, nextAway] = resolveDistinctPair(
      students,
      preselectedHomeId || homeId,
      preselectedAwayId || awayId
    );
    setHomeId(nextHome);
    setAwayId(nextAway);
  }, [preselectedHomeId, preselectedAwayId, preselectNonce, students]);

  useEffect(() => {
    if (preselectNonce > 0) {
      setMode('1v1');
    }
  }, [preselectNonce]);

  // Reset scores/teams when switching classes
  useEffect(() => {
    if (!currentClass) return;
    if (students.length >= 2) {
      const mid = Math.ceil(students.length / 2);
      setHomeTeamIds(students.slice(0, mid).map((st) => st.id));
      setAwayTeamIds(students.slice(mid).map((st) => st.id));
    } else {
      setHomeTeamIds([]);
      setAwayTeamIds([]);
    }
    setHomeScore(0);
    setAwayScore(0);
    setLineupsIntroTs(null);
    setGoalOverlay(null);
    setWheelPickerSide(null);
    setWinnerReveal(null);
  }, [currentClass?.id]);

  useEffect(() => {
    return () => {
      if (lineupsTimerRef.current) window.clearTimeout(lineupsTimerRef.current);
      if (goalTimerRef.current) window.clearTimeout(goalTimerRef.current);
      if (wheelSpinTimerRef.current) window.clearTimeout(wheelSpinTimerRef.current);
      if (wheelTickTimerRef.current) window.clearInterval(wheelTickTimerRef.current);
      if (wheelKickTimerRef.current) window.clearTimeout(wheelKickTimerRef.current);
      if (winnerAutoTimerRef.current) window.clearTimeout(winnerAutoTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          soundEngine.playWhistle();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const homeStudent: Student | undefined = useMemo(
    () => students.find((st) => st.id === homeId),
    [students, homeId]
  );
  const awayStudent: Student | undefined = useMemo(
    () => students.find((st) => st.id === awayId),
    [students, awayId]
  );

  const homeTeamRoster = useMemo(
    () => students.filter((st) => homeTeamIds.includes(st.id)),
    [students, homeTeamIds]
  );
  const awayTeamRoster = useMemo(
    () => students.filter((st) => awayTeamIds.includes(st.id)),
    [students, awayTeamIds]
  );

  const displayHomeName =
    mode === '1v1' ? homeStudent?.name || s.matchArena.defaultPlayer1 : homeTeamName;
  const displayAwayName =
    mode === '1v1' ? awayStudent?.name || s.matchArena.defaultPlayer2 : awayTeamName;

  const isReady =
    mode === '1v1'
      ? Boolean(homeStudent && awayStudent && homeStudent.id !== awayStudent.id)
      : homeTeamIds.length > 0 && awayTeamIds.length > 0;

  const finishLineupsKickoff = () => {
    if (lineupsTimerRef.current) window.clearTimeout(lineupsTimerRef.current);
    setLineupsIntroTs(null);
    soundEngine.playWhistle();
    if (secondsLeft === 0) setSecondsLeft(timerPreset);
    setTimerRunning(true);
  };

  const handleStartTeamsChallenge = () => {
    if (!isReady) return;
    setTimerRunning(false);
    soundEngine.playBroadcastSting();
    const ts = Date.now();
    setLineupsIntroTs(ts);
    if (lineupsTimerRef.current) window.clearTimeout(lineupsTimerRef.current);
    lineupsTimerRef.current = window.setTimeout(() => {
      setLineupsIntroTs((prev) => {
        if (prev === ts) {
          soundEngine.playWhistle();
          setSecondsLeft((sec) => (sec === 0 ? timerPreset : sec));
          setTimerRunning(true);
          return null;
        }
        return prev;
      });
    }, LINEUPS_INTRO_MS);
  };

  const handleGoal = (side: 'home' | 'away', delta: number) => {
    if (!isReady) return;
    const nextHome = side === 'home' ? Math.max(0, homeScore + delta) : homeScore;
    const nextAway = side === 'away' ? Math.max(0, awayScore + delta) : awayScore;

    setHomeScore(nextHome);
    setAwayScore(nextAway);

    if (delta > 0) {
      soundEngine.playGoalFanfare();
      launchCelebrationConfetti();
      const ts = Date.now();
      setGoalOverlay({
        name: side === 'home' ? displayHomeName : displayAwayName,
        side,
        homeScoreAfter: nextHome,
        awayScoreAfter: nextAway,
        ts,
      });
      if (goalTimerRef.current) window.clearTimeout(goalTimerRef.current);
      goalTimerRef.current = window.setTimeout(() => {
        setGoalOverlay((prev) => (prev?.ts === ts ? null : prev));
      }, 2200);
    } else {
      soundEngine.playPointDown();
    }
  };

  const dismissGoalOverlay = () => {
    if (goalTimerRef.current) window.clearTimeout(goalTimerRef.current);
    setGoalOverlay(null);
  };

  const handleRandomPair = () => {
    if (students.length < 2) return;
    const pool = [...students].sort(() => Math.random() - 0.5);
    if (mode === '1v1') {
      setHomeId(pool[0].id);
      setAwayId(pool[1].id);
      onChangeMatchPlayers?.(pool[0].id, pool[1].id);
    } else {
      const mid = Math.ceil(pool.length / 2);
      setHomeTeamIds(pool.slice(0, mid).map((st) => st.id));
      setAwayTeamIds(pool.slice(mid).map((st) => st.id));
    }
    setHomeScore(0);
    setAwayScore(0);
    soundEngine.playWhistle();
  };

  // Inline Spin Wheel Picker Helpers
  const wheelCandidates = useMemo(() => {
    if (!wheelPickerSide) return [];
    const excludeId = wheelPickerSide === 'home' ? awayId : homeId;
    const filtered = students.filter((st) => st.id !== excludeId);
    return filtered.length > 0 ? filtered : students;
  }, [wheelPickerSide, students, homeId, awayId]);

  const inlineWheelSlices = useMemo(() => {
    if (wheelCandidates.length === 0) return [];
    const count = wheelCandidates.length;
    const radius = 284;
    const cx = 300;
    const cy = 300;
    const sliceAngle = (2 * Math.PI) / count;

    return wheelCandidates.map((student, i) => {
      const startAngle = i * sliceAngle - Math.PI / 2;
      const endAngle = startAngle + sliceAngle;
      const x1 = cx + radius * Math.cos(startAngle);
      const y1 = cy + radius * Math.sin(startAngle);
      const x2 = cx + radius * Math.cos(endAngle);
      const y2 = cy + radius * Math.sin(endAngle);
      const largeArc = sliceAngle > Math.PI ? 1 : 0;

      const pegX = cx + (radius - 6) * Math.cos(startAngle);
      const pegY = cy + (radius - 6) * Math.sin(startAngle);

      const midAngle = startAngle + sliceAngle / 2;
      const textR = radius * 0.72;
      const tx = cx + textR * Math.cos(midAngle);
      const ty = cy + textR * Math.sin(midAngle);
      const deg = (midAngle * 180) / Math.PI;

      const palette = CLUB_PALETTES[i % CLUB_PALETTES.length];
      const d =
        count === 1
          ? `M ${cx},${cy - radius} A ${radius},${radius} 0 1,1 ${cx - 0.01},${cy - radius} Z`
          : `M ${cx},${cy} L ${x1},${y1} A ${radius},${radius} 0 ${largeArc},1 ${x2},${y2} Z`;

      return {
        student,
        d,
        fill: palette.bg,
        textColor: palette.text,
        tx,
        ty,
        pegX,
        pegY,
        deg,
      };
    });
  }, [wheelCandidates]);

  const spinInlineWheel = (side: 'home' | 'away', currentRot: number) => {
    const excludeId = side === 'home' ? awayId : homeId;
    const pool = students.filter((st) => st.id !== excludeId);
    const candidates = pool.length > 0 ? pool : students;
    if (candidates.length === 0) return;

    if (wheelSpinTimerRef.current) window.clearTimeout(wheelSpinTimerRef.current);
    if (wheelTickTimerRef.current) window.clearInterval(wheelTickTimerRef.current);
    if (wheelKickTimerRef.current) window.clearTimeout(wheelKickTimerRef.current);

    const winnerIdx = Math.floor(Math.random() * candidates.length);
    const winner = candidates[winnerIdx];
    const sliceDeg = 360 / candidates.length;
    const sliceCenterDeg = winnerIdx * sliceDeg + sliceDeg / 2;
    const extraSpins = 360 * 6;
    const currentMod = ((currentRot % 360) + 360) % 360;
    const desiredMod = (360 - (sliceCenterDeg % 360)) % 360;
    const deltaMod = (desiredMod - currentMod + 360) % 360;
    const targetAngle = currentRot + extraSpins + deltaMod;

    setWheelWinnerId(null);
    setWheelIsSpinning(true);

    wheelKickTimerRef.current = window.setTimeout(() => {
      setWheelRotation(targetAngle);
    }, 35);

    let ticks = 0;
    wheelTickTimerRef.current = window.setInterval(() => {
      ticks++;
      if (ticks < 24) soundEngine.playWheelTick();
    }, 155);

    wheelSpinTimerRef.current = window.setTimeout(() => {
      if (wheelTickTimerRef.current) window.clearInterval(wheelTickTimerRef.current);
      setWheelIsSpinning(false);
      setWheelWinnerId(winner.id);
      if (side === 'home') {
        setHomeId(winner.id);
        onChangeMatchPlayers?.(winner.id, awayId);
      } else {
        setAwayId(winner.id);
        onChangeMatchPlayers?.(homeId, winner.id);
      }
      soundEngine.playDrawReveal();
      launchCelebrationConfetti();
    }, 3950);
  };

  const openWheelPicker = (side: 'home' | 'away') => {
    if (students.length < 2) return;
    setWheelPickerSide(side);
    setWheelRotation(0);
    setWheelWinnerId(null);
    spinInlineWheel(side, 0);
  };

  const closeWheelPicker = () => {
    if (wheelSpinTimerRef.current) window.clearTimeout(wheelSpinTimerRef.current);
    if (wheelTickTimerRef.current) window.clearInterval(wheelTickTimerRef.current);
    if (wheelKickTimerRef.current) window.clearTimeout(wheelKickTimerRef.current);
    setWheelIsSpinning(false);
    setWheelPickerSide(null);
  };

  const handleResetTimer = (preset = timerPreset) => {
    setTimerRunning(false);
    setTimerPreset(preset);
    setSecondsLeft(preset);
  };

  const handleToggleTimer = () => {
    if (!timerRunning && secondsLeft === 0) setSecondsLeft(timerPreset);
    if (!timerRunning) soundEngine.playWhistle();
    setTimerRunning((r) => !r);
  };

  const finalizeChallenge = (payload: CompleteChallengePayload) => {
    if (winnerAutoTimerRef.current) {
      window.clearTimeout(winnerAutoTimerRef.current);
      winnerAutoTimerRef.current = null;
    }
    setWinnerReveal(null);
    setHomeScore(0);
    setAwayScore(0);
    setTimerRunning(false);
    setSecondsLeft(timerPreset);
    onCompleteMatch(payload);
  };

  const handleFinishChallenge = () => {
    if (!isReady) return;
    setTimerRunning(false);
    if (goalTimerRef.current) {
      window.clearTimeout(goalTimerRef.current);
      setGoalOverlay(null);
    }

    const winnerSide: 'home' | 'away' | 'draw' =
      homeScore > awayScore ? 'home' : awayScore > homeScore ? 'away' : 'draw';
    const winnerName =
      winnerSide === 'home' ? displayHomeName : winnerSide === 'away' ? displayAwayName : '';

    const payload: CompleteChallengePayload = {
      mode,
      title: mode === '1v1' ? s.matchArena.mode1v1 : s.matchArena.modeTeams,
      homeIds: mode === '1v1' ? [homeId] : homeTeamIds,
      awayIds: mode === '1v1' ? [awayId] : awayTeamIds,
      homeName: displayHomeName,
      awayName: displayAwayName,
      homeScore,
      awayScore,
      pointsAwarded: Math.max(1, pointsAwarded),
    };

    if (winnerSide !== 'draw') {
      soundEngine.playDrawReveal();
      launchCelebrationConfetti();
    } else {
      soundEngine.playWhistle();
    }

    const ts = Date.now();
    setWinnerReveal({ payload, winnerSide, winnerName, ts });

    if (winnerAutoTimerRef.current) window.clearTimeout(winnerAutoTimerRef.current);
    winnerAutoTimerRef.current = window.setTimeout(() => {
      finalizeChallenge(payload);
    }, WINNER_REVEAL_AUTO_MS);
  };

  const toggleStudentTeam = (studentId: string, targetSide: 'home' | 'away') => {
    if (targetSide === 'home') {
      setAwayTeamIds((prev) => prev.filter((id) => id !== studentId));
      setHomeTeamIds((prev) => (prev.includes(studentId) ? prev : [...prev, studentId]));
    } else {
      setHomeTeamIds((prev) => prev.filter((id) => id !== studentId));
      setAwayTeamIds((prev) => (prev.includes(studentId) ? prev : [...prev, studentId]));
    }
  };

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const secStr = (sec % 60).toString().padStart(2, '0');
    return `${m}:${secStr}`;
  };

  if (!currentClass || students.length < 2) {
    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-md p-12 text-center">
        <Trophy className="w-10 h-10 mx-auto mb-3 text-[var(--text-muted)]" />
        <p className="text-base font-bold text-[var(--text-secondary)]">
          {s.matchArena.needTwoStudents}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Mode Switch + Teams Intro + Quick Draw Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setMode('1v1')}
            className={`h-9 px-4 rounded text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              mode === '1v1'
                ? 'bg-[var(--epl-plum)] text-white dark:bg-[var(--epl-emerald)] dark:text-[#14061f]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>{s.matchArena.mode1v1}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('teams')}
            className={`h-9 px-4 rounded text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              mode === 'teams'
                ? 'bg-[var(--epl-plum)] text-white dark:bg-[var(--epl-emerald)] dark:text-[#14061f]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{s.matchArena.modeTeams}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'teams' && (
            <button
              type="button"
              disabled={!isReady}
              onClick={handleStartTeamsChallenge}
              className="h-10 px-4 rounded-lg bg-[var(--epl-emerald)] text-[#14061f] text-xs sm:text-sm font-black inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform disabled:opacity-40"
            >
              <Tv className="w-4 h-4" />
              <span>{s.matchArena.startWithLineups}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleRandomPair}
            className="h-10 px-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Shuffle className="w-4 h-4 text-[var(--epl-emerald)]" />
            <span>{s.matchArena.quickDraw}</span>
          </button>
        </div>
      </div>

      {/* Full-Screen TV Broadcast GOAL! Stinger Transition */}
      <AnimatePresence>
        {goalOverlay && (
          <motion.div
            key={`goal-stinger-${goalOverlay.ts}`}
            onClick={dismissGoalOverlay}
            initial={{
              clipPath: lang === 'ar' ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)',
            }}
            animate={{ clipPath: 'inset(0 0% 0 0%)' }}
            exit={{
              clipPath: lang === 'ar' ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)',
            }}
            transition={{ duration: 0.36, ease: [0.77, 0, 0.175, 1] }}
            className="fixed inset-0 z-50 bg-[#14001b] tv-goal-diagonal-stripes flex flex-col items-center justify-center overflow-hidden cursor-pointer select-none"
          >
            <div className="pointer-events-none absolute inset-0 tv-scanlines" />
            <div
              className={`pointer-events-none absolute inset-0 opacity-35 ${
                goalOverlay.side === 'home'
                  ? 'bg-[radial-gradient(circle_at_50%_45%,rgba(0,255,135,0.45)_0%,transparent_64%)]'
                  : 'bg-[radial-gradient(circle_at_50%_45%,rgba(255,40,130,0.45)_0%,transparent_64%)]'
              }`}
            />

            <motion.div
              initial={{ x: lang === 'ar' ? '120vw' : '-120vw' }}
              animate={{ x: lang === 'ar' ? '-120vw' : '120vw' }}
              transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
              className={`pointer-events-none absolute inset-y-0 w-44 -skew-x-12 ${
                goalOverlay.side === 'home' ? 'bg-[#00ff87]' : 'bg-[#ff2882]'
              }`}
            />
            <motion.div
              initial={{ x: lang === 'ar' ? '120vw' : '-120vw' }}
              animate={{ x: lang === 'ar' ? '-120vw' : '120vw' }}
              transition={{ duration: 0.68, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-y-0 w-16 -skew-x-12 bg-white/80"
            />

            <div className="relative z-10 w-full max-w-5xl px-6 flex flex-col items-center text-center gap-6 tv-sheen-once">
              <div className="w-full flex items-center justify-center gap-4 sm:gap-8">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.14, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className={`hidden sm:block h-2 flex-1 origin-right ${
                    goalOverlay.side === 'home' ? 'bg-[#00ff87]' : 'bg-[#ff2882]'
                  }`}
                />
                <motion.div
                  dir="ltr"
                  initial={{ scale: 0.45, opacity: 0, skewX: -12 }}
                  animate={{ scale: 1, opacity: 1, skewX: -8 }}
                  transition={{
                    type: 'spring',
                    stiffness: 340,
                    damping: 18,
                    delay: 0.1,
                  }}
                  className={`font-mono-nums italic font-black tracking-tight uppercase leading-none text-7xl sm:text-9xl md:text-[10.5rem] drop-shadow-[0_14px_38px_rgba(0,0,0,0.85)] ${
                    goalOverlay.side === 'home' ? 'text-[#00ff87]' : 'text-[#ff2882]'
                  }`}
                >
                  {s.matchArena.goalBanner}
                </motion.div>
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.14, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className={`hidden sm:block h-2 flex-1 origin-left ${
                    goalOverlay.side === 'home' ? 'bg-[#00ff87]' : 'bg-[#ff2882]'
                  }`}
                />
              </div>

              <motion.div
                initial={{ y: 28, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.22, duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-stretch overflow-hidden rounded bg-[#230330] border border-white/25 shadow-[0_24px_64px_rgba(0,0,0,0.75)]"
              >
                <div
                  className={`w-2.5 shrink-0 ${
                    goalOverlay.side === 'home' ? 'bg-[#00ff87]' : 'bg-[#ff2882]'
                  }`}
                />
                <div className="flex items-center gap-4 px-6 sm:px-9 py-4">
                  <ClubCrest
                    student={
                      mode === '1v1'
                        ? goalOverlay.side === 'home'
                          ? homeStudent
                          : awayStudent
                        : undefined
                    }
                    label={goalOverlay.name}
                    palette={
                      mode === 'teams'
                        ? CLUB_PALETTES[goalOverlay.side === 'home' ? 0 : 1]
                        : undefined
                    }
                    size="lg"
                  />
                  <span className="font-display text-3xl sm:text-5xl font-black text-white">
                    {goalOverlay.name}
                  </span>
                </div>
              </motion.div>

              <motion.div
                initial={{ y: 18, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.32, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-stretch overflow-hidden rounded bg-black/80 border border-white/20 text-white shadow-xl"
              >
                <div className="w-1.5 bg-[#00ff87]" />
                <div className="px-4 py-2 font-display font-black text-sm sm:text-lg flex items-center max-w-[160px] truncate">
                  {displayHomeName}
                </div>
                <div
                  className={`px-4 py-2 font-mono-nums font-black text-xl sm:text-2xl flex items-center ${
                    goalOverlay.side === 'home'
                      ? 'bg-[#00ff87] text-[#14061f]'
                      : 'bg-[#37003c] text-white'
                  }`}
                >
                  {goalOverlay.homeScoreAfter}
                </div>
                <div className="px-2 py-2 font-mono-nums font-black text-lg bg-[#220026] text-white/60 flex items-center">
                  -
                </div>
                <div
                  className={`px-4 py-2 font-mono-nums font-black text-xl sm:text-2xl flex items-center ${
                    goalOverlay.side === 'away'
                      ? 'bg-[#ff2882] text-white'
                      : 'bg-[#37003c] text-white'
                  }`}
                >
                  {goalOverlay.awayScoreAfter}
                </div>
                <div className="px-4 py-2 font-display font-black text-sm sm:text-lg flex items-center max-w-[160px] truncate">
                  {displayAwayName}
                </div>
                <div className="w-1.5 bg-[#ff2882]" />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Winner Announcement Overlay -> Auto-navigates to Standings & Progress */}
      <AnimatePresence>
        {winnerReveal && (
          <motion.div
            key={`winner-reveal-${winnerReveal.ts}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[55] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          >
            <motion.section
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-4xl overflow-hidden rounded-xl bg-[#13021a] text-white border-2 border-[#00ff87] shadow-[0_32px_100px_rgba(0,0,0,0.9)]"
            >
              <div className="bg-[#250029] border-b border-white/15 px-6 py-3 flex items-center justify-between">
                <span className="font-display text-sm sm:text-base font-black text-[#00ff87]">
                  {s.matchArena.winnerBannerKicker}
                </span>
                <button
                  type="button"
                  onClick={() => finalizeChallenge(winnerReveal.payload)}
                  aria-label={s.modals.closeAria}
                  className="text-white/75 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="px-6 sm:px-10 py-10 text-center space-y-6">
                <motion.div
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 18 }}
                  className="w-24 h-24 mx-auto rounded-2xl bg-[#00ff87] text-[#14061f] flex items-center justify-center shadow-[0_18px_45px_rgba(0,255,135,0.35)]"
                >
                  <Trophy className="w-12 h-12" />
                </motion.div>

                <div className="space-y-2">
                  <h2 className="font-display text-4xl sm:text-6xl font-black text-white leading-tight">
                    {winnerReveal.winnerSide === 'draw'
                      ? s.matchArena.drawBannerTitle
                      : s.matchArena.winnerBannerTitle(winnerReveal.winnerName)}
                  </h2>
                  {winnerReveal.winnerSide !== 'draw' && (
                    <div className="font-display text-xl sm:text-2xl font-black text-[#00ff87]">
                      {s.matchArena.awardedNotice(winnerReveal.payload.pointsAwarded)}
                    </div>
                  )}
                </div>

                {/* Final Score Summary */}
                <div className="inline-flex items-stretch overflow-hidden rounded-lg bg-black/75 border border-white/20">
                  <div className="px-5 py-3 font-display font-black text-lg sm:text-xl flex items-center">
                    {winnerReveal.payload.homeName}
                  </div>
                  <div
                    className={`px-5 py-3 font-mono-nums font-black text-3xl flex items-center ${
                      winnerReveal.winnerSide === 'home'
                        ? 'bg-[#00ff87] text-[#14061f]'
                        : 'bg-[#37003c] text-white'
                    }`}
                  >
                    {winnerReveal.payload.homeScore}
                  </div>
                  <div className="px-2.5 py-3 font-mono-nums font-black text-2xl bg-[#220026] text-white/60 flex items-center">
                    -
                  </div>
                  <div
                    className={`px-5 py-3 font-mono-nums font-black text-3xl flex items-center ${
                      winnerReveal.winnerSide === 'away'
                        ? 'bg-[#ff2882] text-white'
                        : 'bg-[#37003c] text-white'
                    }`}
                  >
                    {winnerReveal.payload.awayScore}
                  </div>
                  <div className="px-5 py-3 font-display font-black text-lg sm:text-xl flex items-center">
                    {winnerReveal.payload.awayName}
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => finalizeChallenge(winnerReveal.payload)}
                    className="h-14 px-8 rounded-lg bg-[#00ff87] text-[#14061f] font-display font-black text-lg inline-flex items-center gap-2 cursor-pointer active:scale-95 transition-transform shadow-xl"
                  >
                    <span>{s.matchArena.goToStandingsProgress}</span>
                  </button>
                </div>
              </div>

              <div className="h-2 w-full bg-white/10 overflow-hidden">
                <motion.div
                  key={`winner-bar-${winnerReveal.ts}`}
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: WINNER_REVEAL_AUTO_MS / 1000, ease: 'linear' }}
                  className={`h-full w-full bg-[#00ff87] ${
                    lang === 'ar' ? 'origin-right' : 'origin-left'
                  }`}
                />
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TV Teams Lineups Intro Overlay */}
      <AnimatePresence>
        {lineupsIntroTs && (
          <motion.div
            key={`lineups-${lineupsIntroTs}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          >
            <motion.section
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-6xl max-h-[92vh] overflow-y-auto rounded-lg bg-[#100217] text-white border-2 border-white/25 shadow-[0_32px_100px_rgba(0,0,0,0.9)]"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 1200 600"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
              >
                <line x1="600" y1="0" x2="600" y2="600" stroke="#00ff87" strokeWidth="2" />
                <circle cx="600" cy="300" r="120" fill="none" stroke="#00ff87" strokeWidth="2" />
              </svg>

              <div className="relative z-10 flex items-stretch justify-between bg-[#250029] border-b border-white/15">
                <div className="flex items-center min-w-0">
                  <div className="tv-wing-start bg-[#00ff87] text-[#14061f] ps-5 pe-8 py-3 font-display font-black text-sm sm:text-lg whitespace-nowrap">
                    {s.matchArena.lineupsTitle}
                  </div>
                  <span className="hidden sm:inline px-4 text-xs sm:text-sm font-extrabold text-white/75">
                    {s.matchArena.lineupsBadge}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setLineupsIntroTs(null)}
                  aria-label={s.matchArena.skipIntro}
                  className="px-4 inline-flex items-center gap-1.5 text-xs font-bold text-white/80 hover:text-white cursor-pointer"
                >
                  <span>{s.matchArena.skipIntro}</span>
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative z-10 px-6 sm:px-10 py-6 border-b border-white/10 bg-black/35 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 text-center">
                <motion.div
                  initial={{ x: lang === 'ar' ? 40 : -40, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.15, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center gap-3"
                >
                  <ClubCrest label={homeTeamName} palette={CLUB_PALETTES[0]} size="lg" />
                  <div className="text-start">
                    <h2 className="font-display text-3xl sm:text-5xl font-black text-[#00ff87] leading-none">
                      {homeTeamName}
                    </h2>
                    <div className="text-xs sm:text-sm font-bold text-white/70 mt-1">
                      {s.matchArena.playersCount(homeTeamRoster.length)}
                    </div>
                  </div>
                </motion.div>

                <span className="font-mono-nums text-2xl sm:text-4xl font-black px-4 py-1.5 rounded bg-[#37003c] border border-white/20 text-white">
                  VS
                </span>

                <motion.div
                  initial={{ x: lang === 'ar' ? -40 : 40, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.15, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center gap-3"
                >
                  <div className="text-end">
                    <h2 className="font-display text-3xl sm:text-5xl font-black text-[#ff2882] leading-none">
                      {awayTeamName}
                    </h2>
                    <div className="text-xs sm:text-sm font-bold text-white/70 mt-1">
                      {s.matchArena.playersCount(awayTeamRoster.length)}
                    </div>
                  </div>
                  <ClubCrest label={awayTeamName} palette={CLUB_PALETTES[1]} size="lg" />
                </motion.div>
              </div>

              <div className="relative z-10 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="font-display text-lg font-black text-[#00ff87]">
                      {homeTeamName}
                    </span>
                    <span className="font-mono-nums text-xs font-bold text-white/60">
                      {s.matchArena.playersCount(homeTeamRoster.length)}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {homeTeamRoster.map((player, idx) => (
                      <motion.div
                        key={player.id}
                        initial={{ x: lang === 'ar' ? 28 : -28, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{
                          delay: 0.28 + idx * 0.08,
                          duration: 0.3,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="flex items-stretch overflow-hidden rounded bg-[#1d0528]/90 border border-[#00ff87]/40"
                      >
                        <div className="tv-wing-start w-12 bg-[#00ff87] text-[#14061f] flex items-center justify-center font-mono-nums text-lg font-black shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </div>
                        <div className="flex items-center justify-between gap-2 px-3 py-2.5 min-w-0 flex-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <ClubCrest student={player} size="sm" />
                            <span className="font-display font-black text-base sm:text-lg truncate">
                              {player.name}
                            </span>
                          </div>
                          <span className="font-mono-nums text-sm font-black text-[#00ff87] shrink-0">
                            {player.points}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="font-display text-lg font-black text-[#ff2882]">
                      {awayTeamName}
                    </span>
                    <span className="font-mono-nums text-xs font-bold text-white/60">
                      {s.matchArena.playersCount(awayTeamRoster.length)}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {awayTeamRoster.map((player, idx) => (
                      <motion.div
                        key={player.id}
                        initial={{ x: lang === 'ar' ? -28 : 28, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{
                          delay: 0.28 + idx * 0.08,
                          duration: 0.3,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="flex items-stretch overflow-hidden rounded bg-[#1d0528]/90 border border-[#ff2882]/45"
                      >
                        <div className="tv-wing-start w-12 bg-[#ff2882] text-white flex items-center justify-center font-mono-nums text-lg font-black shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </div>
                        <div className="flex items-center justify-between gap-2 px-3 py-2.5 min-w-0 flex-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <ClubCrest student={player} size="sm" />
                            <span className="font-display font-black text-base sm:text-lg truncate">
                              {player.name}
                            </span>
                          </div>
                          <span className="font-mono-nums text-sm font-black text-[#ff2882] shrink-0">
                            {player.points}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="relative z-10 px-6 py-4 bg-black/50 border-t border-white/15 flex items-center justify-center">
                <button
                  type="button"
                  onClick={finishLineupsKickoff}
                  className="h-12 px-8 rounded bg-[#00ff87] text-[#14061f] font-display font-black text-lg inline-flex items-center gap-2 cursor-pointer active:scale-95 transition-transform"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>{s.matchArena.kickoffNow}</span>
                </button>
              </div>

              <div className="h-1.5 w-full bg-white/10 overflow-hidden">
                <motion.div
                  key={`lineups-bar-${lineupsIntroTs}`}
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: LINEUPS_INTRO_MS / 1000, ease: 'linear' }}
                  className={`h-full w-full bg-[#00ff87] ${
                    lang === 'ar' ? 'origin-right' : 'origin-left'
                  }`}
                />
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Authentic TV Broadcast Scoreboard */}
      <section className="relative overflow-hidden rounded-lg tv-arena-backdrop text-white border border-white/20 shadow-[0_24px_70px_rgba(0,0,0,0.55)]">
        <div className="h-1 w-full bg-gradient-to-r from-[#00ff87] via-[#37003c] to-[#ff2882]" />
        <div className="pointer-events-none absolute inset-0 tv-scanlines" />

        <svg
          aria-hidden="true"
          viewBox="0 0 1200 500"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none opacity-25"
        >
          <line x1="600" y1="0" x2="600" y2="500" stroke="rgba(0,255,135,0.22)" strokeWidth="2" />
          <circle
            cx="600"
            cy="250"
            r="125"
            fill="none"
            stroke="rgba(0,255,135,0.22)"
            strokeWidth="2"
          />
          <circle cx="600" cy="250" r="5" fill="rgba(0,255,135,0.35)" />
        </svg>

        {/* Top Broadcast Scorebug Strip */}
        <div className="relative z-10 bg-[#18001f]/95 border-b border-white/15 flex flex-wrap items-stretch justify-between gap-3 pe-4 sm:pe-6">
          <div className="flex items-stretch">
            <div className="tv-wing-start bg-[#00ff87] text-[#14061f] ps-5 pe-8 py-2.5 font-display font-black text-sm sm:text-base flex items-center gap-2">
              <span className="bg-[#ff2882] text-white font-mono-nums text-[10px] font-black px-2 py-0.5 rounded-sm tracking-wider">
                LIVE
              </span>
              <span>{s.matchArena.liveTitle}</span>
            </div>
          </div>

          <div className="hidden md:flex items-stretch my-1.5 rounded overflow-hidden bg-black/80 border border-white/15 shadow-inner">
            <div className="w-1.5 bg-[#00ff87]" />
            <span className="px-3 flex items-center font-display font-black text-xs text-white/90 max-w-[140px] truncate">
              {displayHomeName}
            </span>
            <span className="px-3 flex items-center bg-[#37003c] font-mono-nums font-black text-base text-[#00ff87]">
              {homeScore}
            </span>
            <span className="px-1.5 flex items-center bg-[#230027] font-mono-nums font-black text-xs text-white/50">
              -
            </span>
            <span className="px-3 flex items-center bg-[#37003c] font-mono-nums font-black text-base text-[#ff2882]">
              {awayScore}
            </span>
            <span className="px-3 flex items-center font-display font-black text-xs text-white/90 max-w-[140px] truncate">
              {displayAwayName}
            </span>
            <div className="w-1.5 bg-[#ff2882]" />
          </div>

          <div className="flex items-center gap-1.5 py-2">
            {[30, 60, 120].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleResetTimer(preset)}
                className={`h-8 px-2.5 rounded font-mono-nums text-xs font-black cursor-pointer transition-colors ${
                  timerPreset === preset
                    ? 'bg-[#00ff87] text-[#14061f]'
                    : 'bg-white/10 text-white/80 hover:bg-white/20'
                }`}
              >
                {preset < 60 ? `${preset}s` : `${preset / 60}m`}
              </button>
            ))}
          </div>
        </div>

        {/* Main Broadcast Scoreboard Wings + Center Clock Module */}
        <div className="relative z-10 px-4 sm:px-8 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 items-center gap-5">
          {/* Home Broadcast Wing */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="relative overflow-hidden rounded-md bg-[#1d0329]/90 border border-white/20 shadow-[0_18px_45px_rgba(0,0,0,0.5)]">
              <div className="h-1.5 w-full bg-[#00ff87]" />
              <div className="flex items-stretch justify-between">
                <div className="flex-1 min-w-0 p-4 sm:p-5 flex items-center gap-3.5">
                  <ClubCrest
                    student={mode === '1v1' ? homeStudent : undefined}
                    label={displayHomeName}
                    palette={mode === 'teams' ? CLUB_PALETTES[0] : undefined}
                    size="xl"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-2xl sm:text-3xl font-black text-white leading-tight truncate">
                        {displayHomeName}
                      </h2>
                      {mode === '1v1' && (
                        <button
                          type="button"
                          onClick={() => openWheelPicker('home')}
                          title={s.matchArena.pickByWheel}
                          aria-label={`${s.matchArena.playerOneLabel} - ${s.matchArena.pickByWheel}`}
                          className="h-8 px-2.5 rounded bg-white/10 hover:bg-[#00ff87] hover:text-[#14061f] text-[#00ff87] text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                        >
                          <Dices className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {mode === 'teams' && homeTeamRoster.length > 0 && (
                      <p className="text-xs font-bold text-[#00ff87]/85 truncate mt-1">
                        {homeTeamRoster.map((p) => p.name).join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="w-24 sm:w-32 shrink-0 bg-black/80 border-s border-white/15 flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-y-0 end-0 w-1.5 bg-[#00ff87]" />
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={`home-digit-${homeScore}`}
                      initial={{ y: -36, opacity: 0, scale: 0.9 }}
                      animate={{ y: 0, opacity: 1, scale: 1 }}
                      exit={{ y: 36, opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="font-mono-nums text-6xl sm:text-7xl font-black text-white leading-none"
                    >
                      {homeScore}
                    </motion.span>
                  </AnimatePresence>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!isReady}
                onClick={() => handleGoal('home', 1)}
                className="flex-1 h-14 px-6 rounded bg-[#00ff87] text-[#14061f] font-display font-black text-xl inline-flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform disabled:opacity-40 shadow-[0_8px_24px_rgba(0,255,135,0.25)]"
              >
                <Plus className="w-6 h-6 stroke-[3]" />
                <span>{s.matchArena.goalButton}</span>
              </button>
              <button
                type="button"
                disabled={!isReady || homeScore === 0}
                onClick={() => handleGoal('home', -1)}
                className="h-14 w-14 rounded bg-white/10 text-white hover:bg-white/20 border border-white/15 inline-flex items-center justify-center cursor-pointer disabled:opacity-30"
              >
                <Minus className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Center Studio Clock & VS Hub */}
          <div className="lg:col-span-2 flex flex-col items-center justify-center gap-3 py-2">
            <div className="w-full max-w-[220px] rounded-md bg-[#260233]/95 border border-white/20 px-4 py-4 flex flex-col items-center gap-2.5 shadow-2xl">
              <span className="font-mono-nums text-xs font-black tracking-widest text-white/60 uppercase">
                VS
              </span>
              <span
                className={`font-mono-nums text-4xl font-black tracking-tight leading-none ${
                  secondsLeft <= 10 && secondsLeft > 0 ? 'text-[#ff2882]' : 'text-[#00ff87]'
                }`}
              >
                {formatClock(secondsLeft)}
              </span>
              <div className="flex items-center gap-1.5 w-full">
                <button
                  type="button"
                  onClick={handleToggleTimer}
                  className="flex-1 h-9 px-3 rounded bg-[#00ff87] text-[#14061f] font-black text-xs inline-flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-transform"
                >
                  {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{timerRunning ? s.matchArena.pause : s.matchArena.timer}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleResetTimer(timerPreset)}
                  aria-label={s.matchArena.resetTimerAria}
                  className="h-9 w-9 rounded bg-white/10 text-white hover:bg-white/20 inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Away Broadcast Wing */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="relative overflow-hidden rounded-md bg-[#1d0329]/90 border border-white/20 shadow-[0_18px_45px_rgba(0,0,0,0.5)]">
              <div className="h-1.5 w-full bg-[#ff2882]" />
              <div className="flex items-stretch justify-between">
                <div className="w-24 sm:w-32 shrink-0 bg-black/80 border-e border-white/15 flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-y-0 start-0 w-1.5 bg-[#ff2882]" />
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={`away-digit-${awayScore}`}
                      initial={{ y: -36, opacity: 0, scale: 0.9 }}
                      animate={{ y: 0, opacity: 1, scale: 1 }}
                      exit={{ y: 36, opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="font-mono-nums text-6xl sm:text-7xl font-black text-white leading-none"
                    >
                      {awayScore}
                    </motion.span>
                  </AnimatePresence>
                </div>

                <div className="flex-1 min-w-0 p-4 sm:p-5 flex items-center justify-end gap-3.5 text-end">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-end gap-2">
                      {mode === '1v1' && (
                        <button
                          type="button"
                          onClick={() => openWheelPicker('away')}
                          title={s.matchArena.pickByWheel}
                          aria-label={`${s.matchArena.playerTwoLabel} - ${s.matchArena.pickByWheel}`}
                          className="h-8 px-2.5 rounded bg-white/10 hover:bg-[#ff2882] hover:text-white text-[#ff2882] text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                        >
                          <Dices className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <h2 className="font-display text-2xl sm:text-3xl font-black text-white leading-tight truncate">
                        {displayAwayName}
                      </h2>
                    </div>
                    {mode === 'teams' && awayTeamRoster.length > 0 && (
                      <p className="text-xs font-bold text-[#ff2882]/90 truncate mt-1">
                        {awayTeamRoster.map((p) => p.name).join(' · ')}
                      </p>
                    )}
                  </div>
                  <ClubCrest
                    student={mode === '1v1' ? awayStudent : undefined}
                    label={displayAwayName}
                    palette={mode === 'teams' ? CLUB_PALETTES[1] : undefined}
                    size="xl"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!isReady}
                onClick={() => handleGoal('away', 1)}
                className="flex-1 h-14 px-6 rounded bg-[#ff2882] text-white font-display font-black text-xl inline-flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform disabled:opacity-40 shadow-[0_8px_24px_rgba(255,40,130,0.25)]"
              >
                <Plus className="w-6 h-6 stroke-[3]" />
                <span>{s.matchArena.goalButton}</span>
              </button>
              <button
                type="button"
                disabled={!isReady || awayScore === 0}
                onClick={() => handleGoal('away', -1)}
                className="h-14 w-14 rounded bg-white/10 text-white hover:bg-white/20 border border-white/15 inline-flex items-center justify-center cursor-pointer disabled:opacity-30"
              >
                <Minus className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="relative z-10 bg-black/55 border-t border-white/15 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-white/75">{s.matchArena.winnerPointsLabel}</span>
            {[3, 5, 10].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setPointsAwarded(val)}
                className={`h-9 px-3.5 rounded font-mono-nums text-xs font-black cursor-pointer ${
                  pointsAwarded === val
                    ? 'bg-[#00ff87] text-[#14061f]'
                    : 'bg-white/10 text-white'
                }`}
              >
                +{val}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!isReady}
            onClick={handleFinishChallenge}
            className="h-12 px-6 rounded bg-[#00ff87] text-[#14061f] font-display font-black text-base inline-flex items-center gap-2 cursor-pointer active:scale-95 transition-transform disabled:opacity-40"
          >
            <Flag className="w-4 h-4" />
            <span>{s.matchArena.finishMatch}</span>
          </button>
        </div>
      </section>

      {/* Competitor Selectors + Direct Spin Wheel Picker Buttons */}
      {mode === '1v1' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <select
              aria-label={s.matchArena.playerOneLabel}
              value={homeId}
              onChange={(e) => {
                const nextHome = e.target.value;
                setHomeId(nextHome);
                onChangeMatchPlayers?.(nextHome, awayId);
              }}
              className="flex-1 min-w-0 h-12 px-4 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-sm font-bold text-[var(--text-primary)]"
            >
              {students.map((st) => (
                <option key={st.id} value={st.id} disabled={st.id === awayId}>
                  {st.name} ({st.points})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => openWheelPicker('home')}
              className="h-12 px-4 rounded-md bg-[var(--epl-emerald)] text-[#14061f] text-xs sm:text-sm font-black inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer active:scale-95 transition-transform"
            >
              <Dices className="w-4 h-4" />
              <span>{s.matchArena.pickByWheel}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label={s.matchArena.playerTwoLabel}
              value={awayId}
              onChange={(e) => {
                const nextAway = e.target.value;
                setAwayId(nextAway);
                onChangeMatchPlayers?.(homeId, nextAway);
              }}
              className="flex-1 min-w-0 h-12 px-4 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-sm font-bold text-[var(--text-primary)]"
            >
              {students.map((st) => (
                <option key={st.id} value={st.id} disabled={st.id === homeId}>
                  {st.name} ({st.points})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => openWheelPicker('away')}
              className="h-12 px-4 rounded-md bg-[var(--epl-crimson)] text-white text-xs sm:text-sm font-black inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer active:scale-95 transition-transform"
            >
              <Dices className="w-4 h-4" />
              <span>{s.matchArena.pickByWheel}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-md p-4 space-y-3">
            <input
              type="text"
              value={homeTeamName}
              onChange={(e) => setHomeTeamName(e.target.value)}
              className="w-full h-10 px-3 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] font-bold text-sm"
            />
            <div className="flex flex-wrap gap-1.5">
              {students.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => toggleStudentTeam(st.id, 'home')}
                  className={`h-8 px-3 rounded text-xs font-bold cursor-pointer ${
                    homeTeamIds.includes(st.id)
                      ? 'bg-[var(--epl-emerald)] text-[#14061f]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {st.name}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-md p-4 space-y-3">
            <input
              type="text"
              value={awayTeamName}
              onChange={(e) => setAwayTeamName(e.target.value)}
              className="w-full h-10 px-3 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] font-bold text-sm"
            />
            <div className="flex flex-wrap gap-1.5">
              {students.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => toggleStudentTeam(st.id, 'away')}
                  className={`h-8 px-3 rounded text-xs font-bold cursor-pointer ${
                    awayTeamIds.includes(st.id)
                      ? 'bg-[var(--epl-crimson)] text-white'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {st.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Inline TV Spin-Wheel Picker Modal */}
      <AnimatePresence>
        {wheelPickerSide && (
          <motion.div
            key="arena-wheel-picker"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={closeWheelPicker}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          >
            <motion.section
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-4xl overflow-hidden rounded-lg bg-[#120319] text-white border-2 border-white/25 shadow-[0_32px_100px_rgba(0,0,0,0.9)]"
            >
              <div className="flex items-stretch justify-between bg-[#250029] border-b border-white/15">
                <div
                  className={`tv-wing-start ps-5 pe-8 py-3 font-display font-black text-base sm:text-lg flex items-center gap-2 ${
                    wheelPickerSide === 'home'
                      ? 'bg-[#00ff87] text-[#14061f]'
                      : 'bg-[#ff2882] text-white'
                  }`}
                >
                  <Dices className="w-5 h-5 shrink-0" />
                  <span>
                    {wheelPickerSide === 'home'
                      ? s.matchArena.wheelDraftHome
                      : s.matchArena.wheelDraftAway}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={closeWheelPicker}
                  aria-label={s.modals.closeAria}
                  className="px-4 inline-flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 sm:p-6 space-y-5">
                <div className="relative w-full h-[300px] sm:h-[360px] overflow-hidden rounded-lg bg-[#0d0213] border border-white/15 shadow-inner">
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_60%_100%_at_50%_0%,rgba(0,255,135,0.2)_0%,transparent_75%)]" />

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 z-20 drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]"
                  >
                    <svg width="46" height="44" viewBox="0 0 46 44">
                      <polygon
                        points="23,42 4,4 42,4"
                        fill={wheelPickerSide === 'home' ? '#00ff87' : '#ff2882'}
                        stroke="#ffffff"
                        strokeWidth="3"
                        strokeLinejoin="round"
                      />
                      <circle cx="23" cy="11" r="4" fill="#14061f" />
                    </svg>
                  </div>

                  <div className="absolute top-8 left-1/2 -translate-x-1/2 w-[660px] sm:w-[800px] aspect-square pointer-events-none">
                    <svg
                      viewBox="0 0 600 600"
                      className="w-full h-full drop-shadow-[0_18px_50px_rgba(0,0,0,0.8)]"
                      style={{
                        transformOrigin: '50% 50%',
                        transform: `rotate(${wheelRotation}deg)`,
                        transition: wheelIsSpinning
                          ? 'transform 3.9s cubic-bezier(0.12, 0.85, 0.18, 1)'
                          : 'none',
                      }}
                    >
                      <circle
                        cx="300"
                        cy="300"
                        r="293"
                        fill="#160720"
                        stroke={wheelPickerSide === 'home' ? '#00ff87' : '#ff2882'}
                        strokeWidth="6"
                      />
                      {inlineWheelSlices.map((slice) => (
                        <g key={slice.student.id}>
                          <path
                            d={slice.d}
                            fill={slice.fill}
                            stroke="rgba(255,255,255,0.28)"
                            strokeWidth="2"
                          />
                          <text
                            x={slice.tx}
                            y={slice.ty}
                            fill={slice.textColor}
                            fontSize={
                              wheelCandidates.length > 16
                                ? '16'
                                : wheelCandidates.length > 10
                                ? '19'
                                : '22'
                            }
                            fontWeight="900"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            transform={`rotate(${slice.deg}, ${slice.tx}, ${slice.ty})`}
                          >
                            {slice.student.name}
                          </text>
                          <circle
                            cx={slice.pegX}
                            cy={slice.pegY}
                            r="4.5"
                            fill="#ffffff"
                            stroke="#14061f"
                            strokeWidth="1.5"
                          />
                        </g>
                      ))}
                      <circle
                        cx="300"
                        cy="300"
                        r="34"
                        fill="#37003c"
                        stroke={wheelPickerSide === 'home' ? '#00ff87' : '#ff2882'}
                        strokeWidth="5"
                      />
                    </svg>
                  </div>

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0d0213] via-[#0d0213]/60 to-transparent z-10" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 bg-black/45 border border-white/15 rounded-lg px-5 py-4">
                  {wheelWinnerId ? (
                    (() => {
                      const picked = students.find((st) => st.id === wheelWinnerId);
                      return picked ? (
                        <motion.div
                          initial={{ scale: 0.9, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="flex items-center gap-3.5 min-w-0"
                        >
                          <ClubCrest student={picked} size="md" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white/65">
                              {wheelPickerSide === 'home'
                                ? s.matchArena.playerOneLabel
                                : s.matchArena.playerTwoLabel}
                            </div>
                            <div className="font-display text-2xl sm:text-3xl font-black text-white truncate">
                              {picked.name}
                            </div>
                          </div>
                        </motion.div>
                      ) : null;
                    })()
                  ) : (
                    <div className="font-display text-lg font-black text-white/80">
                      {s.randomDraw.spinning}
                    </div>
                  )}

                  <div className="flex items-center gap-2 ms-auto">
                    <button
                      type="button"
                      disabled={wheelIsSpinning}
                      onClick={() => spinInlineWheel(wheelPickerSide, wheelRotation)}
                      className="h-11 px-5 rounded bg-white/10 hover:bg-white/20 text-white text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                    >
                      <Dices className="w-4 h-4" />
                      <span>{s.matchArena.spinAgain}</span>
                    </button>
                    <button
                      type="button"
                      onClick={closeWheelPicker}
                      className={`h-11 px-6 rounded font-display font-black text-sm cursor-pointer active:scale-95 transition-transform ${
                        wheelPickerSide === 'home'
                          ? 'bg-[#00ff87] text-[#14061f]'
                          : 'bg-[#ff2882] text-white'
                      }`}
                    >
                      {s.matchArena.confirmPick}
                    </button>
                  </div>
                </div>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
