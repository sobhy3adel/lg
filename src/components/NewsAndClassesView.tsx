import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRightLeft,
  Download,
  FolderOpen,
  GripVertical,
  Lock,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { ClassRoom, Language, Student } from '../types/league';
import { sortStandings } from '../utils/leagueHelpers';
import { getStrings } from '../utils/i18n';
import { ClubCrest } from './ClubCrest';

interface NewsAndClassesViewProps {
  classes: ClassRoom[];
  currentClass: ClassRoom | null;
  onSelectClass: (classId: string) => void;
  onCreateClassClick: () => void;
  onEditCurrentClassClick: () => void;
  onDeleteClass: (classId: string) => void;
  onMoveStudent: (studentId: string, fromClassId: string, toClassId: string) => void;
  onCreateDemoClass: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  lang: Language;
}

interface DragTransferState {
  student: Student;
  fromClassId: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
}

export const NewsAndClassesView: React.FC<NewsAndClassesViewProps> = ({
  classes,
  currentClass,
  onSelectClass,
  onCreateClassClick,
  onEditCurrentClassClick,
  onDeleteClass,
  onMoveStudent,
  onCreateDemoClass,
  onExportJson,
  onImportJson,
  lang,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const s = getStrings(lang);
  const [dragState, setDragState] = useState<DragTransferState | null>(null);
  const [hoverClassId, setHoverClassId] = useState<string | null>(null);
  const [quickMoveKey, setQuickMoveKey] = useState<string | null>(null);

  const dragRef = useRef<DragTransferState | null>(null);
  const hoverClassIdRef = useRef<string | null>(null);

  useEffect(() => {
    dragRef.current = dragState;
  }, [dragState]);

  useEffect(() => {
    hoverClassIdRef.current = hoverClassId;
  }, [hoverClassId]);

  useEffect(() => {
    if (!dragState) return;

    const resolveDropClassId = (clientX: number, clientY: number): string | null => {
      if (typeof document.elementsFromPoint !== 'function') return null;
      const els = document.elementsFromPoint(clientX, clientY);
      for (const el of els) {
        if (el instanceof HTMLElement) {
          const dropTarget = el.closest('[data-drop-class-id]') as HTMLElement | null;
          const id = dropTarget?.dataset.dropClassId;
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
      const next: DragTransferState = {
        ...cur,
        x: ev.clientX,
        y: ev.clientY,
        active: movedEnough,
      };
      dragRef.current = next;
      setDragState(next);

      if (movedEnough) {
        const targetId = resolveDropClassId(ev.clientX, ev.clientY);
        const validTarget = targetId && targetId !== cur.fromClassId ? targetId : null;
        hoverClassIdRef.current = validTarget;
        setHoverClassId(validTarget);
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
    if (!quickMoveKey) return;
    const onDocDown = (ev: PointerEvent) => {
      const target = ev.target as HTMLElement | null;
      if (target?.closest('[data-quick-move-menu]')) return;
      setQuickMoveKey(null);
    };
    window.addEventListener('pointerdown', onDocDown);
    return () => window.removeEventListener('pointerdown', onDocDown);
  }, [quickMoveKey]);

  const hoveredTargetClass = hoverClassId
    ? classes.find((c) => c.id === hoverClassId) || null
    : null;

  const canDragTransfer = classes.length >= 2;

  return (
    <div className={`w-full space-y-5 ${dragState?.active ? 'select-none' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text-primary)]">
          {s.classesView.title}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCreateClassClick}
            className="h-10 px-4 rounded-xl bg-[var(--epl-emerald)] text-[#14061f] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{s.classesView.newClass}</span>
          </button>
          {currentClass && (
            <button
              type="button"
              onClick={onEditCurrentClassClick}
              className="h-10 px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs sm:text-sm font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{s.classesView.editCurrent}</span>
            </button>
          )}
        </div>
      </div>

      {canDragTransfer && (
        <div className="rounded-xl border border-[var(--epl-emerald)]/35 bg-[var(--epl-emerald)]/8 px-4 py-2.5 flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[var(--text-primary)]">
          <ArrowRightLeft className="w-4 h-4 text-[var(--epl-emerald)] shrink-0" />
          <span>{s.classesView.dragHint}</span>
        </div>
      )}

      {classes.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center space-y-4">
          <p className="text-sm text-[var(--text-secondary)]">{s.classesView.empty}</p>
          <button
            type="button"
            onClick={onCreateDemoClass}
            className="h-10 px-4 rounded-xl bg-[var(--epl-plum)] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#00ff87]" />
            <span>{s.classesView.demoClass}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
          {classes.map((cls) => {
            const isActive = currentClass?.id === cls.id;
            const isLockedHidden = Boolean(cls.password) && !isActive;
            const sortedRoster = sortStandings(cls.students);
            const leader = sortedRoster[0];
            const isDraggingFromHere = Boolean(dragState?.active && dragState.fromClassId === cls.id);
            const isDropTarget = Boolean(
              dragState?.active && dragState.fromClassId !== cls.id
            );
            const isHoveredDrop = hoverClassId === cls.id && dragState?.active;
            const otherClasses = classes.filter((c) => c.id !== cls.id);

            return (
              <section
                key={cls.id}
                data-drop-class-id={cls.id}
                className={`rounded-2xl border transition-all duration-150 flex flex-col overflow-hidden ${
                  isHoveredDrop
                    ? 'border-2 border-[#00ff87] bg-[#00ff87]/10 ring-4 ring-[#00ff87]/20 shadow-xl scale-[1.01]'
                    : isDropTarget
                    ? 'border-dashed border-2 border-[var(--epl-emerald)]/55 bg-[var(--bg-surface)]'
                    : isActive
                    ? 'border-[var(--epl-emerald)]/60 bg-[var(--bg-surface)] shadow-md'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                }`}
              >
                {/* Class Header */}
                <div
                  className={`p-4 border-b border-[var(--border-hairline)] flex items-start justify-between gap-3 ${
                    isActive ? 'bg-[var(--bg-elevated)]' : ''
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-black text-lg text-[var(--text-primary)] truncate">
                        {cls.name}
                      </h3>
                      {cls.password && <Lock className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] flex flex-wrap items-center gap-2">
                      <span className="tabular-nums font-bold">
                        {s.classesView.studentsCount(cls.students.length)}
                      </span>
                      {leader && !isLockedHidden && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">
                            {s.classesView.leaderPrefix(leader.name, leader.points)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectClass(cls.id)}
                      className={`h-9 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-[var(--epl-emerald)] text-[#14061f] font-black'
                          : 'bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--epl-emerald)]'
                      }`}
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>{isActive ? s.classesView.opened : s.classesView.open}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteClass(cls.id)}
                      aria-label={s.classesView.deleteAria(cls.name)}
                      className="h-9 w-9 rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--epl-crimson)] inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Drop Hover Banner */}
                {isHoveredDrop && (
                  <div className="px-4 py-2.5 bg-[#00ff87] text-[#14061f] text-xs font-black text-center">
                    {s.classesView.dropHereLabel(cls.name)}
                  </div>
                )}

                {/* Draggable Roster */}
                <div className="p-3 space-y-1.5 max-h-[360px] overflow-y-auto">
                  {isLockedHidden ? (
                    <div className="py-8 px-4 text-center text-xs font-semibold text-[var(--text-muted)] space-y-2">
                      <Lock className="w-5 h-5 mx-auto opacity-70" />
                      <p>{s.classesView.lockedRosterHint}</p>
                    </div>
                  ) : sortedRoster.length === 0 ? (
                    <div
                      className={`py-8 px-4 text-center text-xs font-semibold rounded-xl border border-dashed ${
                        isHoveredDrop
                          ? 'border-[#00ff87] text-[var(--epl-emerald)]'
                          : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
                      }`}
                    >
                      {s.classesView.noStudentsInClass}
                    </div>
                  ) : (
                    sortedRoster.map((student, idx) => {
                      const isBeingDragged =
                        isDraggingFromHere && dragState?.student.id === student.id;
                      const menuKey = `${cls.id}:${student.id}`;
                      const menuOpen = quickMoveKey === menuKey;

                      return (
                        <div
                          key={student.id}
                          className={`relative rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 transition-all ${
                            isBeingDragged
                              ? 'opacity-35 scale-[0.98] border-dashed border-[var(--epl-emerald)] bg-[var(--bg-elevated)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]/75 hover:border-[var(--epl-emerald)]/55'
                          }`}
                        >
                          <div
                            onPointerDown={(ev) => {
                              if (!canDragTransfer) return;
                              if (ev.button !== 0 && ev.pointerType === 'mouse') return;
                              const targetEl = ev.target as HTMLElement | null;
                              if (targetEl?.closest('[data-quick-move-menu]')) return;
                              setQuickMoveKey(null);
                              const next: DragTransferState = {
                                student,
                                fromClassId: cls.id,
                                startX: ev.clientX,
                                startY: ev.clientY,
                                x: ev.clientX,
                                y: ev.clientY,
                                active: false,
                              };
                              dragRef.current = next;
                              setDragState(next);
                            }}
                            className={`flex items-center gap-2.5 min-w-0 flex-1 ${
                              canDragTransfer
                                ? 'touch-none cursor-grab active:cursor-grabbing'
                                : ''
                            }`}
                          >
                            {canDragTransfer && (
                              <GripVertical className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                            )}
                            <span className="font-mono-nums text-xs font-black text-[var(--text-muted)] w-5 text-center shrink-0">
                              {idx + 1}
                            </span>
                            <ClubCrest student={student} size="sm" />
                            <span className="font-bold text-sm text-[var(--text-primary)] truncate">
                              {student.name}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-mono-nums text-xs font-black px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--epl-emerald)]">
                              {student.points}
                            </span>

                            {otherClasses.length > 0 && (
                              <div className="relative" data-quick-move-menu>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setQuickMoveKey((cur) => (cur === menuKey ? null : menuKey));
                                  }}
                                  title={s.classesView.quickMoveLabel}
                                  aria-label={s.pointsBoard.moveAria(student.name)}
                                  className="w-7 h-7 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--epl-emerald)] hover:border-[var(--epl-emerald)] inline-flex items-center justify-center cursor-pointer"
                                >
                                  <ArrowRightLeft className="w-3.5 h-3.5" />
                                </button>

                                {menuOpen && (
                                  <div className="absolute end-0 top-full mt-1 z-30 min-w-[175px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl p-1.5 space-y-1">
                                    <div className="px-2 py-1 text-[10px] font-black text-[var(--text-muted)]">
                                      {s.pointsBoard.moveToClassTitle(student.name)}
                                    </div>
                                    {otherClasses.map((targetCls) => (
                                      <button
                                        key={targetCls.id}
                                        type="button"
                                        onClick={() => {
                                          setQuickMoveKey(null);
                                          onMoveStudent(student.id, cls.id, targetCls.id);
                                        }}
                                        className="w-full text-start px-2.5 py-1.5 rounded-lg text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--epl-emerald)] hover:text-[#14061f] flex items-center justify-between gap-2 cursor-pointer transition-colors"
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
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Floating Drag Ghost Pill */}
      {dragState?.active && (
        <div
          dir="ltr"
          className="fixed z-50 pointer-events-none"
          style={{
            left: dragState.x,
            top: dragState.y,
            transform: 'translate(-50%, -115%)',
          }}
        >
          <div
            dir={lang === 'ar' ? 'rtl' : 'ltr'}
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#1a0322]/95 text-white border-2 border-[#00ff87] shadow-[0_20px_50px_rgba(0,0,0,0.65)] min-w-[210px]"
          >
            <ClubCrest student={dragState.student} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="font-display font-black text-sm truncate">
                {dragState.student.name}
              </div>
              <div className="text-[11px] font-bold text-[#00ff87] truncate">
                {hoveredTargetClass
                  ? s.classesView.movingBadge(hoveredTargetClass.name)
                  : `${dragState.student.points}`}
              </div>
            </div>
            <ArrowRightLeft className="w-4 h-4 text-[#00ff87] shrink-0" />
          </div>
        </div>
      )}

      {/* Backup Controls */}
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportJson(file);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={onCreateDemoClass}
          className="h-10 px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[var(--epl-emerald)]" />
          <span>{s.classesView.demoClass}</span>
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="h-10 px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <span>{s.classesView.importJson}</span>
        </button>
        <button
          type="button"
          onClick={onExportJson}
          className="h-10 px-4 rounded-xl bg-[var(--epl-plum)] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{s.classesView.exportJson}</span>
        </button>
      </div>
    </div>
  );
};
