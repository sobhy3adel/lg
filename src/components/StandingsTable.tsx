import React, { useMemo, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { ArrowDown, ArrowUp, Plus, Swords, TrendingUp, Trophy, X } from 'lucide-react';
import { ClassRoom, CompetitionImpact, EditableCategory, Language } from '../types/league';
import { sortStandings } from '../utils/leagueHelpers';
import { getCategoryLabel, getStrings } from '../utils/i18n';
import { ClubCrest } from './ClubCrest';

interface StandingsTableProps {
  currentClass: ClassRoom | null;
  onUpdatePoints: (studentId: string, category: EditableCategory, delta: number) => void;
  onSendToMatch: (studentId: string, side: 'home' | 'away') => void;
  competitionImpact?: CompetitionImpact | null;
  onDismissImpact?: () => void;
  lang: Language;
}

export const StandingsTable: React.FC<StandingsTableProps> = ({
  currentClass,
  onUpdatePoints,
  onSendToMatch,
  competitionImpact,
  onDismissImpact,
  lang,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const s = getStrings(lang);

  const sortedStudents = useMemo(() => {
    if (!currentClass) return [];
    return sortStandings(currentClass.students);
  }, [currentClass]);

  const maxPoints = sortedStudents.length > 0 ? Math.max(sortedStudents[0].points, 1) : 1;

  if (!currentClass || currentClass.students.length === 0) {
    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-md p-12 text-center">
        <Trophy className="w-10 h-10 mx-auto mb-3 text-[var(--text-muted)]" />
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          {s.standings.emptyTitle}
        </h2>
      </div>
    );
  }

  const topThree = sortedStudents.slice(0, 3);
  const impactEntries = competitionImpact ? Object.values(competitionImpact.changes) : [];

  return (
    <div className="space-y-6">
      {/* Broadcast Section Header */}
      <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-3">
        <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text-primary)]">
          {s.standings.title}
        </h1>
        <span className="font-mono-nums text-base font-bold text-[var(--text-secondary)]">
          {s.standings.studentsCount(sortedStudents.length)}
        </span>
      </div>

      {/* Post-Competition Before -> After Impact Report */}
      <AnimatePresence>
        {competitionImpact && impactEntries.length > 0 && (
          <motion.section
            key={competitionImpact.id}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-lg overflow-hidden bg-[#16021e] text-white border-2 border-[#00ff87] shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
          >
            <div className="bg-[#280030] border-b border-white/15 flex flex-wrap items-center justify-between gap-3 pe-4">
              <div className="flex items-center min-w-0">
                <div className="tv-wing-start bg-[#00ff87] text-[#14061f] ps-5 pe-8 py-2.5 font-display font-black text-sm sm:text-base flex items-center gap-2 whitespace-nowrap">
                  <TrendingUp className="w-4 h-4 shrink-0" />
                  <span>{s.standings.progressBannerTitle}</span>
                </div>
                <span className="px-4 text-xs sm:text-sm font-black text-white/90 truncate">
                  {competitionImpact.winnerSide === 'draw'
                    ? s.standings.progressDrawTitle
                    : s.standings.progressWinnerLabel(
                        competitionImpact.winnerName,
                        competitionImpact.pointsAwarded
                      )}
                </span>
              </div>

              {onDismissImpact && (
                <button
                  type="button"
                  onClick={onDismissImpact}
                  className="h-8 px-3 rounded bg-white/10 hover:bg-white/20 text-xs font-bold text-white/85 inline-flex items-center gap-1 cursor-pointer my-1.5"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{s.standings.dismissProgress}</span>
                </button>
              )}
            </div>

            <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {impactEntries.map((entry) => {
                const rankDiff = entry.oldRank - entry.newRank;
                const wonPoints = entry.pointsDelta > 0;
                return (
                  <div
                    key={entry.studentId}
                    className={`rounded-md p-3.5 border flex items-center justify-between gap-3 ${
                      wonPoints
                        ? 'bg-[#2a0335] border-[#00ff87]/70'
                        : 'bg-white/5 border-white/15'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="font-display font-black text-base sm:text-lg text-white truncate">
                        {entry.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-white/75">
                        <span className="font-mono-nums">{s.standings.beforePts(entry.oldPoints)}</span>
                        <span aria-hidden="true">→</span>
                        <span
                          className={`font-mono-nums font-black ${
                            wonPoints ? 'text-[#00ff87]' : 'text-white'
                          }`}
                        >
                          {s.standings.afterPts(entry.newPoints)}
                        </span>
                        {wonPoints && (
                          <span className="font-mono-nums font-black text-[#00ff87]">
                            (+{entry.pointsDelta})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-end shrink-0 space-y-1">
                      <div className="flex items-center justify-end gap-1.5 font-mono-nums text-xs font-bold text-white/70">
                        <span>{s.standings.beforeRank(entry.oldRank)}</span>
                        <span aria-hidden="true">→</span>
                        <span
                          className={`text-sm font-black ${
                            rankDiff > 0
                              ? 'text-[#00ff87]'
                              : rankDiff < 0
                              ? 'text-[#ff2882]'
                              : 'text-white'
                          }`}
                        >
                          {s.standings.afterRank(entry.newRank)}
                        </span>
                      </div>
                      {rankDiff !== 0 && (
                        <div
                          className={`inline-flex items-center gap-0.5 font-mono-nums text-xs font-black ${
                            rankDiff > 0 ? 'text-[#00ff87]' : 'text-[#ff2882]'
                          }`}
                        >
                          {rankDiff > 0 ? (
                            <ArrowUp className="w-3.5 h-3.5 stroke-[3]" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 stroke-[3]" />
                          )}
                          <span>{Math.abs(rankDiff)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* TV Broadcast Top 3 Podium Panels */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {topThree.map((student, index) => {
          const rank = index + 1;
          const isFirst = rank === 1;
          return (
            <button
              key={student.id}
              type="button"
              onClick={() => setExpandedId(expandedId === student.id ? null : student.id)}
              className={`text-start rounded-md overflow-hidden border cursor-pointer transition-colors flex items-stretch justify-between ${
                isFirst
                  ? 'bg-[#2a0030] text-white border-[#00ff87]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)] hover:border-[var(--epl-emerald)]/70'
              }`}
            >
              <div
                className={`tv-wing-start w-20 ps-3 pe-5 flex items-center justify-center shrink-0 ${
                  isFirst
                    ? 'bg-[#00ff87] text-[#14061f]'
                    : rank === 2
                    ? 'bg-[#37003c] text-slate-200'
                    : 'bg-[#37003c] text-amber-400'
                }`}
              >
                <span className="font-mono-nums text-5xl font-black leading-none">{rank}</span>
              </div>

              <div className="flex items-center justify-between gap-3 px-4 py-4 min-w-0 flex-1">
                <div className="flex items-center gap-3 min-w-0">
                  <ClubCrest student={student} size="md" />
                  <div className="font-display font-black text-xl sm:text-2xl truncate">
                    {student.name}
                  </div>
                </div>

                <div
                  className={`font-mono-nums text-4xl font-black leading-none shrink-0 ${
                    isFirst ? 'text-[#00ff87]' : 'text-[var(--epl-emerald)]'
                  }`}
                >
                  {student.points}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* TV Broadcast Class Standings Strips */}
      <LayoutGroup>
        <div className="space-y-2">
          {sortedStudents.map((student, index) => {
            const rank = index + 1;
            const prevRank = student.previousRank ?? rank;
            const diff = prevRank - rank;
            const pct = Math.round((student.points / maxPoints) * 100);
            const isExpanded = expandedId === student.id;
            const isLeader = rank === 1;
            const impactDelta = competitionImpact?.changes[student.id];

            return (
              <motion.div
                key={student.id}
                layout="position"
                transition={{
                  layout: { type: 'spring', stiffness: 250, damping: 25 },
                }}
                style={{ position: 'relative', zIndex: diff > 0 || impactDelta ? 15 : 1 }}
                className={`rounded-md border overflow-hidden transition-colors ${
                  impactDelta && impactDelta.pointsDelta > 0
                    ? 'bg-[#2a0030] text-white border-[#00ff87] ring-2 ring-[#00ff87]/50'
                    : isLeader
                    ? 'bg-[#2a0030] text-white border-[#00ff87]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)]'
                }`}
              >
                {/* Main Broadcast Strip */}
                <div className="flex flex-wrap sm:flex-nowrap items-stretch justify-between">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : student.id)}
                    className="flex items-stretch min-w-0 flex-1 text-start cursor-pointer"
                  >
                    <div
                      className={`tv-wing-start w-20 sm:w-24 ps-3 pe-5 flex items-center justify-center gap-1 shrink-0 ${
                        isLeader || (impactDelta && impactDelta.pointsDelta > 0)
                          ? 'bg-[#00ff87] text-[#14061f]'
                          : rank <= 3
                          ? 'bg-[#37003c] text-[#00ff87]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-e border-[var(--border-hairline)]'
                      }`}
                    >
                      <span className="font-mono-nums text-4xl sm:text-5xl font-black leading-none">
                        {rank}
                      </span>
                      {diff > 0 ? (
                        <ArrowUp
                          className={`w-4 h-4 stroke-[3] ${
                            isLeader || (impactDelta && impactDelta.pointsDelta > 0)
                              ? 'text-[#14061f]'
                              : 'text-[#00ff87]'
                          }`}
                        />
                      ) : diff < 0 ? (
                        <ArrowDown className="w-4 h-4 stroke-[3] text-[#ff2882]" />
                      ) : null}
                    </div>

                    <div className="flex items-center gap-3.5 px-4 py-3 min-w-0 flex-1">
                      <ClubCrest student={student} size="md" />

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                          <span className="font-display font-black text-lg sm:text-2xl truncate">
                            {student.name}
                          </span>
                          {impactDelta && (
                            <span
                              className={`text-xs sm:text-sm font-bold font-mono-nums ${
                                impactDelta.pointsDelta > 0
                                  ? 'text-[#00ff87]'
                                  : isLeader
                                  ? 'text-white/75'
                                  : 'text-[var(--text-secondary)]'
                              }`}
                            >
                              {s.standings.beforeRank(impactDelta.oldRank)} →{' '}
                              {s.standings.afterRank(impactDelta.newRank)} ·{' '}
                              {s.standings.beforePts(impactDelta.oldPoints)} →{' '}
                              {s.standings.afterPts(impactDelta.newPoints)}
                              {impactDelta.pointsDelta > 0 ? ` (+${impactDelta.pointsDelta})` : ''}
                            </span>
                          )}
                        </div>
                        <div
                          className={`w-full max-w-md h-1.5 overflow-hidden ${
                            isLeader || (impactDelta && impactDelta.pointsDelta > 0)
                              ? 'bg-white/15'
                              : 'bg-[var(--bg-subtle)]'
                          }`}
                        >
                          <div
                            className="h-full bg-[#00ff87] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </button>

                  {/* Live Score & Quick +1 / -1 */}
                  <div className="flex items-center gap-3 px-4 py-3 shrink-0 ms-auto sm:ms-0">
                    <div
                      className={`font-mono-nums text-3xl sm:text-4xl font-black min-w-[52px] text-center ${
                        isLeader || (impactDelta && impactDelta.pointsDelta > 0)
                          ? 'text-[#00ff87]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {student.points}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdatePoints(student.id, 'concentration', 1)}
                        aria-label={`+1 ${student.name}`}
                        className="w-10 h-10 rounded bg-[#00ff87] text-[#14061f] font-black inline-flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                      >
                        <Plus className="w-5 h-5 stroke-[3]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdatePoints(student.id, 'concentration', -1)}
                        aria-label={`-1 ${student.name}`}
                        className={`w-9 h-10 rounded font-bold inline-flex items-center justify-center cursor-pointer active:scale-90 transition-transform ${
                          isLeader || (impactDelta && impactDelta.pointsDelta > 0)
                            ? 'bg-white/15 text-white hover:bg-white/25'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--epl-crimson)]'
                        }`}
                      >
                        <span className="text-lg font-black leading-none">-</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Smooth Height-Only Expandable Strip */}
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div
                        className={`px-4 sm:px-6 py-3.5 border-t flex flex-wrap items-center justify-between gap-4 ${
                          isLeader || (impactDelta && impactDelta.pointsDelta > 0)
                            ? 'border-white/15 bg-black/30'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          {(['concentration', 'commitment', 'oralExam', 'behavior'] as const).map(
                            (cat) => (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => onUpdatePoints(student.id, cat, 1)}
                                className={`h-9 px-3 rounded text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-95 ${
                                  isLeader || (impactDelta && impactDelta.pointsDelta > 0)
                                    ? 'bg-white/10 hover:bg-white/20 text-white'
                                    : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)]'
                                }`}
                              >
                                <span>{getCategoryLabel(cat, lang)}</span>
                                <span className="font-mono-nums text-[#00ff87] font-black">
                                  {student[cat]}
                                </span>
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            )
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onSendToMatch(student.id, 'home')}
                          className="h-9 px-3.5 rounded bg-[#00ff87] text-[#14061f] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Swords className="w-3.5 h-3.5" />
                          <span>{s.standings.sendToMatch}</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </LayoutGroup>
    </div>
  );
};
