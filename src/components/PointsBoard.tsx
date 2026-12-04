import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowRightLeft,
  ArrowUp,
  GripVertical,
  ListOrdered,
  Lock,
  Minus,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Table2,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import { ClassRoom, EditableCategory, Language, Student } from '../types/league';
import { sortStandings } from '../utils/leagueHelpers';
import { getCategoryLabel, getStrings } from '../utils/i18n';
import { ClubCrest } from './ClubCrest';

interface PointsBoardProps {
  currentClass: ClassRoom | null;
  classes: ClassRoom[];
  lastOvertake: {
    studentId: string;
    studentName: string;
    newRank: number;
    passedNames: string[];
    timestamp: number;
  } | null;
  onUpdatePoints: (studentId: string, category: EditableCategory, delta: number) => void;
  onQuickBonus: (studentId: string, amount: number) => void;
  onAddStudentClick: () => void;
  onEditStudentClick: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onMoveStudent: (studentId: string, fromClassId: string, toClassId: string) => void;
  onCreateDemoClass: () => void;
  onCreateClassClick: () => void;
  onImportJson: (file: File) => void;
  lang: Language;
}

interface BoardDragState {
  student: Student;
  fromClassId: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
}

const CATEGORIES: EditableCategory[] = [
  'concentration',
  'commitment',
  'oralExam',
  'behavior',
];

export const PointsBoard: React.FC<PointsBoardProps> = ({
  currentClass,
  classes,
  lastOvertake,
  onUpdatePoints,
  onQuickBonus,
  onAddStudentClick,
  onEditStudentClick,
  onDeleteStudent,
  onMoveStudent,
  onCreateDemoClass,
  onCreateClassClick,
  onImportJson,
  lang,
}) => {
  const [viewMode, setViewMode] = useState<'interactive' | 'table'>('interactive');
  const [searchQuery, setSearchQuery] = useState('');
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const s = getStrings(lang);

  const [dragState, setDragState] = useState<BoardDragState | null>(null);
  const [hoverClassId, setHoverClassId] = useState<string | null>(null);
  const [moveMenuStudentId, setMoveMenuStudentId] = useState<string | null>(null);

  const dragRef = useRef<BoardDragState | null>(null);
  const hoverClassIdRef = useRef<string | null>(null);

  useEffect(() => {
    dragRef.current = dragState;
  }, [dragState]);

  useEffect(() => {
    hoverClassIdRef.current = hoverClassId;
  }, [hoverClassId]);

  const otherClasses = useMemo(
    () => (currentClass ? classes.filter((c) => c.id !== currentClass.id) : []),
    [classes, currentClass]
  );

  useEffect(() => {
    if (!dragState) return;

    const resolveDockTarget = (clientX: number, clientY: number): string | null => {
      if (typeof document.elementsFromPoint !== 'function') return null;
      const els = document.elementsFromPoint(clientX, clientY);
      for (const el of els) {
        if (el instanceof HTMLElement) {
          const zone = el.closest('[data-points-drop-class-id]') as HTMLElement | null;
          const id = zone?.dataset.pointsDropClassId;
          if (id) return id;
        }
      }
      return null;
    };

    const onPointerMove = (ev: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const dx = ev.clientX - cur.startX;
      const dy = ev.clientY - cur.startY;
      const movedEnough = cur.active || Math.hypot(dx, dy) >= 6;
      const next: BoardDragState = {
        ...cur,
        x: ev.clientX,
        y: ev.clientY,
        active: movedEnough,
      };
      dragRef.current = next;
      setDragState(next);

      if (movedEnough) {
        const targetId = resolveDockTarget(ev.clientX, ev.clientY);
        const valid = targetId && targetId !== cur.fromClassId ? targetId : null;
        hoverClassIdRef.current = valid;
        setHoverClassId(valid);
      }
    };

    const finishDrag = (commit: boolean) => {
      const cur = dragRef.current;
      const targetId = hoverClassIdRef.current;
      dragRef.current = null;
      hoverClassIdRef.current = null;
      setDragState(null);
      setHoverClassId(null);

      if (commit && cur?.active && targetId && targetId !== cur.fromClassId) {
        onMoveStudent(cur.student.id, cur.fromClassId, targetId);
      }
    };

    const onPointerUp = () => finishDrag(true);
    const onPointerCancel = () => finishDrag(false);
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') finishDrag(false);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [Boolean(dragState), onMoveStudent]);

  useEffect(() => {
    if (!moveMenuStudentId) return;
    const onDocDown = (ev: PointerEvent) => {
      const t = ev.target as HTMLElement | null;
      if (t?.closest('[data-board-move-menu]')) return;
      setMoveMenuStudentId(null);
    };
    window.addEventListener('pointerdown', onDocDown);
    return () => window.removeEventListener('pointerdown', onDocDown);
  }, [moveMenuStudentId]);

  const sortedAll = useMemo(() => {
    if (!currentClass) return [];
    return sortStandings(currentClass.students);
  }, [currentClass]);

  const rankLookup = useMemo(() => {
    const map = new Map<string, number>();
    sortedAll.forEach((st, idx) => map.set(st.id, idx + 1));
    return map;
  }, [sortedAll]);

  const students = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedAll.filter((st) => (q ? st.name.toLowerCase().includes(q) : true));
  }, [sortedAll, searchQuery]);

  const maxPoints = sortedAll.length > 0 ? Math.max(sortedAll[0].points, 1) : 1;

  if (!currentClass) {
    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-8 sm:p-12 text-center max-w-xl mx-auto my-8 space-y-5 shadow-sm">
        <div className="space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-black text-[var(--text-primary)]">
            {s.pointsBoard.pickClassTitle}
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-[var(--text-secondary)]">
            {s.pointsBoard.emptySubtitle}
          </p>
        </div>
        <input
          ref={importInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImportJson(f);
            e.target.value = '';
          }}
        />
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={onCreateClassClick}
            className="h-12 px-6 rounded-xl bg-[var(--epl-emerald)] text-[#14061f] font-display font-black text-sm inline-flex items-center gap-2 cursor-pointer shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>{s.pointsBoard.newClass}</span>
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="h-12 px-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-bold text-sm inline-flex items-center gap-2 cursor-pointer hover:border-[var(--epl-emerald)]"
          >
            <Upload className="w-4 h-4 text-[var(--epl-emerald)]" />
            <span>{s.pointsBoard.importBackup}</span>
          </button>
        </div>
        <div>
          <button
            type="button"
            onClick={onCreateDemoClass}
            className="text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--epl-emerald)]" />
            <span>{s.pointsBoard.demoClass}</span>
          </button>
        </div>
      </div>
    );
  }

  const hoveredDockClass = hoverClassId
    ? otherClasses.find((c) => c.id === hoverClassId) || null
    : null;

  const startBoardDrag = (ev: React.PointerEvent, student: Student) => {
    if (otherClasses.length === 0) return;
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;
    ev.stopPropagation();
    setMoveMenuStudentId(null);
    const next: BoardDragState = {
      student,
      fromClassId: currentClass.id,
      startX: ev.clientX,
      startY: ev.clientY,
      x: ev.clientX,
      y: ev.clientY,
      active: false,
    };
    dragRef.current = next;
    setDragState(next);
  };

  return (
    <div className={`space-y-4 ${dragState?.active ? 'select-none' : ''}`}>
      {/* Top Broadcast Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight">
          {currentClass.name}
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[170px]">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={s.pointsBoard.searchPlaceholder}
              className="w-full h-10 ps-9 pe-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-center p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setViewMode('interactive')}
              className={`h-8 px-3 rounded text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'interactive'
                  ? 'bg-[var(--epl-plum)] text-white dark:bg-[var(--epl-emerald)] dark:text-[#14061f]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <ListOrdered className="w-4 h-4" />
              <span>{s.pointsBoard.interactiveView}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`h-8 px-3 rounded text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[var(--epl-plum)] text-white dark:bg-[var(--epl-emerald)] dark:text-[#14061f]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Table2 className="w-4 h-4" />
              <span>{s.pointsBoard.tableView}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onAddStudentClick}
            className="h-10 px-4 rounded-lg bg-[var(--epl-emerald)] text-[#14061f] text-sm font-black inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{s.pointsBoard.addStudents}</span>
          </button>
        </div>
      </div>

      {/* TV Broadcast Top-Center Breaking Overtake Graphic (Zero layout shift) */}
      <AnimatePresence>
        {lastOvertake && (
          <motion.div
            key={lastOvertake.timestamp}
            initial={{
              opacity: 0,
              y: -24,
              clipPath: lang === 'ar' ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)',
            }}
            animate={{ opacity: 1, y: 0, clipPath: 'inset(0 0% 0 0%)' }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-20 inset-x-0 mx-auto z-50 pointer-events-none w-[calc(100vw-2rem)] max-w-xl"
          >
            <div className="flex items-stretch overflow-hidden rounded-md bg-[#1a0322]/96 backdrop-blur-md text-white border border-[#00ff87] shadow-[0_18px_50px_rgba(0,0,0,0.6)] tv-sheen-once">
              <div className="tv-wing-start bg-[#00ff87] text-[#14061f] ps-5 pe-7 py-2.5 flex items-center gap-1.5 font-mono-nums text-2xl font-black shrink-0">
                <ArrowUp className="w-5 h-5 stroke-[3]" />
                <span>#{lastOvertake.newRank}</span>
              </div>
              <div className="px-4 py-2.5 flex items-center font-display font-black text-sm sm:text-lg truncate">
                {lastOvertake.newRank === 1
                  ? s.pointsBoard.overtakeLeader(lastOvertake.studentName)
                  : s.pointsBoard.overtakeClimb(
                      lastOvertake.studentName,
                      lastOvertake.passedNames.join(lang === 'ar' ? ' و ' : ' & '),
                      lastOvertake.newRank
                    )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {students.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg p-10 text-center">
          <p className="text-[var(--text-secondary)] mb-4">{s.pointsBoard.noStudents}</p>
          <button
            type="button"
            onClick={onAddStudentClick}
            className="h-10 px-5 rounded-lg bg-[var(--epl-emerald)] text-[#14061f] text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{s.pointsBoard.addStudents}</span>
          </button>
        </div>
      ) : viewMode === 'interactive' ? (
        /* Interactive TV Broadcast Standings Chyrons */
        <LayoutGroup>
          <div className="space-y-2.5">
            {students.map((student) => {
              const rank = rankLookup.get(student.id) || 1;
              const prevRank = student.previousRank ?? rank;
              const diff = prevRank - rank;
              const pct = Math.round((student.points / maxPoints) * 100);
              const isLeader = rank === 1;
              const justOvertook = lastOvertake?.studentId === student.id;
              const isBeingDragged = Boolean(
                dragState?.active && dragState.student.id === student.id
              );
              const moveMenuOpen = moveMenuStudentId === student.id;

              return (
                <motion.article
                  key={`${student.id}-${justOvertook ? lastOvertake?.timestamp : 'base'}`}
                  layout="position"
                  transition={{
                    layout: { type: 'spring', stiffness: 220, damping: 24, mass: 0.9 },
                  }}
                  style={{
                    position: 'relative',
                    zIndex: moveMenuOpen ? 40 : justOvertook ? 30 : diff > 0 ? 15 : 1,
                  }}
                  className={`rounded-md border transition-colors duration-300 ${
                    justOvertook ? 'tv-sheen-once' : ''
                  } ${
                    isBeingDragged
                      ? 'opacity-45 border-dashed border-[#00ff87]'
                      : justOvertook
                      ? 'bg-[#2a0030] text-white border-[#00ff87] ring-2 ring-[#00ff87]/70 shadow-2xl'
                      : isLeader
                      ? 'bg-[#2a0030] text-white border-[#00ff87]/80'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)]'
                  }`}
                >
                  <div className="flex flex-col xl:flex-row xl:items-stretch justify-between">
                    {/* Start Side: Solid Broadcast Rank Wing + Drag Handle + Crest + Name */}
                    <div className="flex items-stretch xl:w-[32%] min-w-0">
                      <div
                        className={`tv-wing-start w-20 sm:w-24 ps-3 pe-5 flex flex-col items-center justify-center shrink-0 ${
                          isLeader || justOvertook
                            ? 'bg-[#00ff87] text-[#14061f]'
                            : rank <= 3
                            ? 'bg-[#37003c] text-[#00ff87]'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-e border-[var(--border-hairline)]'
                        }`}
                      >
                        <span className="font-mono-nums text-4xl sm:text-5xl font-black leading-none">
                          {rank}
                        </span>
                        {diff !== 0 && (
                          <span
                            className={`font-mono-nums text-[11px] font-black inline-flex items-center gap-0.5 mt-0.5 ${
                              diff > 0
                                ? isLeader || justOvertook
                                  ? 'text-[#14061f]'
                                  : 'text-[#00ff87]'
                                : 'text-[#ff2882]'
                            }`}
                          >
                            {diff > 0 ? (
                              <>
                                <ArrowUp className="w-3 h-3 stroke-[3]" />
                                <span>{diff}</span>
                              </>
                            ) : (
                              <>
                                <ArrowDown className="w-3 h-3 stroke-[3]" />
                                <span>{Math.abs(diff)}</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 sm:gap-3 px-3 sm:px-4 py-3 min-w-0 flex-1">
                        {otherClasses.length > 0 && (
                          <button
                            type="button"
                            onPointerDown={(ev) => startBoardDrag(ev, student)}
                            title={s.pointsBoard.dragToMoveAria(student.name)}
                            aria-label={s.pointsBoard.dragToMoveAria(student.name)}
                            className={`w-7 h-10 rounded flex items-center justify-center shrink-0 touch-none cursor-grab active:cursor-grabbing ${
                              isLeader || justOvertook
                                ? 'text-white/60 hover:text-[#00ff87] hover:bg-white/10'
                                : 'text-[var(--text-muted)] hover:text-[var(--epl-emerald)] hover:bg-[var(--bg-elevated)]'
                            }`}
                          >
                            <GripVertical className="w-4 h-4" />
                          </button>
                        )}

                        <ClubCrest student={student} size="md" />

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <h3 className="font-display font-black text-lg sm:text-2xl truncate leading-tight">
                            {student.name}
                          </h3>
                          <div
                            className={`w-full h-1.5 overflow-hidden ${
                              isLeader || justOvertook ? 'bg-white/15' : 'bg-[var(--bg-subtle)]'
                            }`}
                          >
                            <div
                              className="h-full bg-[#00ff87] transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Middle: Broadcast Micro-Stat Control Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-4 py-2.5 xl:py-3 flex-1 items-center">
                      {CATEGORIES.map((cat) => {
                        const catLabel = getCategoryLabel(cat, lang);
                        return (
                          <div
                            key={cat}
                            className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded border ${
                              isLeader || justOvertook
                                ? 'bg-black/30 border-white/15'
                                : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div
                                className={`text-[11px] font-bold truncate ${
                                  isLeader || justOvertook
                                    ? 'text-white/75'
                                    : 'text-[var(--text-secondary)]'
                                }`}
                              >
                                {catLabel}
                              </div>
                              <div className="font-mono-nums text-lg font-black leading-tight">
                                {student[cat]}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onUpdatePoints(student.id, cat, 1)}
                                aria-label={`+1 ${catLabel} ${student.name}`}
                                className="w-8 h-8 rounded bg-[#00ff87] text-[#14061f] inline-flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                              >
                                <Plus className="w-4 h-4 stroke-[3]" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdatePoints(student.id, cat, -1)}
                                aria-label={`-1 ${catLabel} ${student.name}`}
                                className={`w-7 h-8 rounded inline-flex items-center justify-center cursor-pointer active:scale-90 transition-transform ${
                                  isLeader || justOvertook
                                    ? 'bg-white/15 text-white hover:bg-white/25'
                                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--epl-crimson)]'
                                }`}
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* End Side: Total Score Wing + Quick +3 + Move/Edit/Delete */}
                    <div className="flex items-center justify-between xl:justify-end gap-2 px-4 pb-3 xl:pb-0 xl:py-3 shrink-0">
                      <div
                        className={`font-mono-nums text-4xl font-black min-w-[54px] text-center ${
                          isLeader || justOvertook
                            ? 'text-[#00ff87]'
                            : 'text-[var(--epl-emerald)]'
                        }`}
                      >
                        {student.points}
                      </div>

                      <button
                        type="button"
                        onClick={() => onQuickBonus(student.id, 3)}
                        className={`h-9 px-3 rounded text-xs font-black inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-transform ${
                          isLeader || justOvertook
                            ? 'bg-[#00ff87] text-[#14061f]'
                            : 'bg-[var(--epl-plum)] text-white'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[3]" />
                        <span>3</span>
                      </button>

                      {otherClasses.length > 0 && (
                        <div className="relative" data-board-move-menu>
                          <button
                            type="button"
                            onClick={() =>
                              setMoveMenuStudentId((cur) =>
                                cur === student.id ? null : student.id
                              )
                            }
                            title={s.pointsBoard.moveAria(student.name)}
                            aria-label={s.pointsBoard.moveAria(student.name)}
                            className={`w-8 h-9 rounded inline-flex items-center justify-center cursor-pointer ${
                              isLeader || justOvertook
                                ? 'text-white/80 hover:text-[#00ff87] hover:bg-white/10'
                                : 'text-[var(--text-secondary)] hover:text-[var(--epl-emerald)] hover:bg-[var(--bg-elevated)]'
                            }`}
                          >
                            <ArrowRightLeft className="w-4 h-4" />
                          </button>

                          {moveMenuOpen && (
                            <div className="absolute end-0 top-full mt-1 z-50 min-w-[185px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl p-1.5 space-y-1">
                              <div className="px-2.5 py-1 text-[10px] font-black text-[var(--text-muted)]">
                                {s.pointsBoard.moveToClassTitle(student.name)}
                              </div>
                              {otherClasses.map((targetCls) => (
                                <button
                                  key={targetCls.id}
                                  type="button"
                                  onClick={() => {
                                    setMoveMenuStudentId(null);
                                    onMoveStudent(student.id, currentClass.id, targetCls.id);
                                  }}
                                  className="w-full text-start px-2.5 py-1.5 rounded-lg text-xs font-bold hover:bg-[var(--epl-emerald)] hover:text-[#14061f] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                                >
                                  <span className="truncate">{targetCls.name}</span>
                                  <span className="font-mono-nums text-[10px] opacity-75">
                                    {targetCls.students.length}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => onEditStudentClick(student)}
                        aria-label={s.pointsBoard.editAria(student.name)}
                        className={`w-8 h-9 rounded inline-flex items-center justify-center cursor-pointer ${
                          isLeader || justOvertook
                            ? 'text-white/75 hover:bg-white/10'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                        }`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteStudent(student.id)}
                        aria-label={s.pointsBoard.deleteAria(student.name)}
                        className={`w-8 h-9 rounded inline-flex items-center justify-center cursor-pointer ${
                          isLeader || justOvertook
                            ? 'text-white/75 hover:text-[#ff2882]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--epl-crimson)]'
                        }`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </LayoutGroup>
      ) : (
        /* Broadcast Table View */
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="bg-[#37003c] text-white text-xs sm:text-sm">
                  <th className="py-3 px-4 font-bold text-center w-16">#</th>
                  <th className="py-3 px-4 font-bold text-start">{s.pointsBoard.tableStudentCol}</th>
                  <th className="py-3 px-4 font-bold text-center">{s.pointsBoard.tablePointsCol}</th>
                  {CATEGORIES.map((cat) => (
                    <th key={cat} className="py-3 px-3 font-bold text-center whitespace-nowrap">
                      {getCategoryLabel(cat, lang)}
                    </th>
                  ))}
                  <th className="py-3 px-4 font-bold text-center">{s.pointsBoard.tableActionsCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {students.map((student) => (
                  <tr key={student.id} className="hover:bg-[var(--bg-elevated)]">
                    <td className="py-3 px-4 text-center font-mono-nums text-2xl font-black text-[var(--epl-emerald)]">
                      {rankLookup.get(student.id)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        {otherClasses.length > 0 && (
                          <button
                            type="button"
                            onPointerDown={(ev) => startBoardDrag(ev, student)}
                            title={s.pointsBoard.dragToMoveAria(student.name)}
                            aria-label={s.pointsBoard.dragToMoveAria(student.name)}
                            className="w-7 h-7 rounded text-[var(--text-muted)] hover:text-[var(--epl-emerald)] inline-flex items-center justify-center touch-none cursor-grab active:cursor-grabbing shrink-0"
                          >
                            <GripVertical className="w-4 h-4" />
                          </button>
                        )}
                        <ClubCrest student={student} size="sm" />
                        <span className="font-bold text-sm text-[var(--text-primary)]">
                          {student.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono-nums text-2xl font-black text-[var(--epl-emerald)]">
                      {student.points}
                    </td>
                    {CATEGORIES.map((cat) => (
                      <td key={cat} className="py-3 px-3 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onUpdatePoints(student.id, cat, 1)}
                            className="w-8 h-8 rounded bg-[var(--epl-emerald)] text-[#14061f] inline-flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[3]" />
                          </button>
                          <span className="font-mono-nums text-base font-black w-6 text-center">
                            {student[cat]}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdatePoints(student.id, cat, -1)}
                            className="w-8 h-8 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)] inline-flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    ))}
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center gap-1">
                        {otherClasses.length > 0 && (
                          <div className="relative" data-board-move-menu>
                            <button
                              type="button"
                              onClick={() =>
                                setMoveMenuStudentId((cur) =>
                                  cur === student.id ? null : student.id
                                )
                              }
                              title={s.pointsBoard.moveAria(student.name)}
                              aria-label={s.pointsBoard.moveAria(student.name)}
                              className="w-8 h-8 rounded text-[var(--text-secondary)] hover:text-[var(--epl-emerald)] inline-flex items-center justify-center cursor-pointer"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                            </button>
                            {moveMenuStudentId === student.id && (
                              <div className="absolute end-0 top-full mt-1 z-50 min-w-[185px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl p-1.5 space-y-1 text-start">
                                <div className="px-2.5 py-1 text-[10px] font-black text-[var(--text-muted)]">
                                  {s.pointsBoard.moveToClassTitle(student.name)}
                                </div>
                                {otherClasses.map((targetCls) => (
                                  <button
                                    key={targetCls.id}
                                    type="button"
                                    onClick={() => {
                                      setMoveMenuStudentId(null);
                                      onMoveStudent(student.id, currentClass.id, targetCls.id);
                                    }}
                                    className="w-full text-start px-2.5 py-1.5 rounded-lg text-xs font-bold hover:bg-[var(--epl-emerald)] hover:text-[#14061f] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                                  >
                                    <span className="truncate">{targetCls.name}</span>
                                    <span className="font-mono-nums text-[10px] opacity-75">
                                      {targetCls.students.length}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => onEditStudentClick(student)}
                          aria-label={s.pointsBoard.editAria(student.name)}
                          className="w-8 h-8 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteStudent(student.id)}
                          aria-label={s.pointsBoard.deleteAria(student.name)}
                          className="w-8 h-8 rounded text-[var(--text-secondary)] hover:text-[var(--epl-crimson)] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bottom Target-Class Drop Dock when dragging a student on PointsBoard */}
      <AnimatePresence>
        {dragState?.active && otherClasses.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 28 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-4 inset-x-0 mx-auto z-40 w-[calc(100vw-2rem)] max-w-4xl rounded-2xl border-2 border-[#00ff87] bg-[#16011e]/95 backdrop-blur-md p-3.5 shadow-[0_24px_70px_rgba(0,0,0,0.78)] text-white"
          >
            <div className="text-xs font-black text-[#00ff87] text-center mb-2.5">
              {s.pointsBoard.dropDockTitle}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {otherClasses.map((targetCls) => {
                const isOver = hoverClassId === targetCls.id;
                return (
                  <div
                    key={targetCls.id}
                    data-points-drop-class-id={targetCls.id}
                    className={`min-w-[150px] max-w-[240px] px-4 py-2.5 rounded-xl border-2 transition-all flex items-center justify-between gap-2.5 ${
                      isOver
                        ? 'border-[#00ff87] bg-[#00ff87] text-[#14061f] scale-105 shadow-lg'
                        : 'border-dashed border-white/30 bg-white/8 text-white'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-1.5">
                      {targetCls.password && <Lock className="w-3.5 h-3.5 shrink-0 opacity-75" />}
                      <span className="font-display font-black text-sm truncate">
                        {targetCls.name}
                      </span>
                    </div>
                    <span
                      className={`font-mono-nums text-xs font-black px-2 py-0.5 rounded shrink-0 ${
                        isOver ? 'bg-[#14061f]/15 text-[#14061f]' : 'bg-white/10 text-[#00ff87]'
                      }`}
                    >
                      {targetCls.students.length}
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Student Drag Card */}
      {dragState?.active && (
        <div
          dir="ltr"
          className="fixed z-50 pointer-events-none"
          style={{
            left: dragState.x,
            top: dragState.y,
            transform: 'translate(-50%, -120%)',
          }}
        >
          <div
            dir={lang === 'ar' ? 'rtl' : 'ltr'}
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#1a0322]/95 text-white border-2 border-[#00ff87] shadow-[0_20px_50px_rgba(0,0,0,0.65)] min-w-[205px]"
          >
            <ClubCrest student={dragState.student} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="font-display font-black text-sm truncate">
                {dragState.student.name}
              </div>
              <div className="text-[11px] font-bold text-[#00ff87] truncate">
                {hoveredDockClass
                  ? s.pointsBoard.dropHereAction(hoveredDockClass.name)
                  : `${dragState.student.points}`}
              </div>
            </div>
            <ArrowRightLeft className="w-4 h-4 text-[#00ff87] shrink-0" />
          </div>
        </div>
      )}
    </div>
  );
};
