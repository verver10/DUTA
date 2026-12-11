import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  DURATION_OPTIONS,
  DurationOption,
  RankingsByDuration,
} from '../utils/storage';
import { PixelTrophySprite } from './PixelSprites';

interface RankingBoardProps {
  rankings: RankingsByDuration;
  activeTab: DurationOption;
  onSelectTab: (duration: DurationOption) => void;
  highlightedEntryId: string | null;
  onClearDuration: (duration: DurationOption) => void;
  disabled?: boolean;
}

const RANK_LABELS: Record<1 | 2 | 3, string> = {
  1: '1ST',
  2: '2ND',
  3: '3RD',
};

function formatDateShort(ts: number): string {
  try {
    const d = new Date(ts);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${mm}.${dd} ${hh}:${min}`;
  } catch {
    return '';
  }
}

export const RankingBoard: React.FC<RankingBoardProps> = ({
  rankings,
  activeTab,
  onSelectTab,
  highlightedEntryId,
  onClearDuration,
  disabled = false,
}) => {
  const [confirmingReset, setConfirmingReset] = useState(false);

  const key = String(activeTab) as '5' | '30' | '60';
  const entries = rankings[key];
  const slots: (1 | 2 | 3)[] = [1, 2, 3];
  const activeLabel = DURATION_OPTIONS.find((d) => d.value === activeTab)?.label ?? `${activeTab}초`;

  const handleTabClick = (value: DurationOption) => {
    setConfirmingReset(false);
    onSelectTab(value);
  };

  const handleResetConfirm = () => {
    onClearDuration(activeTab);
    setConfirmingReset(false);
  };

  return (
    <aside
      className="pixel-cabinet flex h-full flex-col justify-between bg-[#1e293b] p-5"
      aria-label="시간별 랭킹 TOP 3"
    >
      <div>
        <div className="flex items-baseline justify-between gap-2 border-b-2 border-slate-700 pb-3">
          <h2 className="text-base font-bold tracking-tight text-slate-50 whitespace-nowrap">
            명예의 전당 TOP 3
          </h2>
          <span className="text-xs text-slate-400 whitespace-nowrap">
            브라우저 저장
          </span>
        </div>

        {/* Duration segmented tabs in exact order: 5초 · 30초 · 1분 */}
        <div
          className="mt-4 grid grid-cols-3 gap-1.5 bg-[#0f172a] p-1.5 border-2 border-slate-700"
          role="tablist"
          aria-label="랭킹 시간대 선택"
        >
          {DURATION_OPTIONS.map((option) => {
            const isSelected = activeTab === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleTabClick(option.value)}
                className={`py-2 px-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 shadow-[inset_0_-2px_0_#b45309]'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {/* Fixed 3 ranking slots */}
        <ol className="mt-4 space-y-2.5" aria-label={`${activeLabel} TOP 3 순위`}>
          {slots.map((rank) => {
            const entry = entries[rank - 1];
            const isHighlighted = Boolean(entry && highlightedEntryId && entry.id === highlightedEntryId);

            return (
              <li
                key={rank}
                className={`flex items-center justify-between gap-3 border-2 px-3.5 py-3 transition-colors ${
                  isHighlighted
                    ? 'border-amber-400 bg-amber-500/15'
                    : entry
                      ? 'border-slate-700 bg-[#131c2e]'
                      : 'border-slate-800 bg-[#111827]/70'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex shrink-0 items-center gap-1.5">
                    <PixelTrophySprite rank={rank} className="h-5 w-5" />
                    <span
                      className={`font-arcade-mono text-xs font-bold ${
                        rank === 1
                          ? 'text-amber-400'
                          : rank === 2
                            ? 'text-slate-300'
                            : 'text-amber-600'
                      }`}
                    >
                      {RANK_LABELS[rank]}
                    </span>
                  </div>

                  {entry ? (
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold text-slate-100">
                          {entry.nickname}
                        </span>
                        {isHighlighted && (
                          <span className="font-arcade-mono text-[11px] font-bold text-amber-400 whitespace-nowrap">
                            NEW
                          </span>
                        )}
                      </div>
                      <div className="font-arcade-mono text-[11px] text-slate-400">
                        {formatDateShort(entry.achievedAt)}
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 truncate">
                      아직 기록이 없습니다
                    </span>
                  )}
                </div>

                <div className="shrink-0 text-right">
                  {entry ? (
                    <span className="font-arcade-mono text-base font-bold text-emerald-400 whitespace-nowrap">
                      {entry.score}점
                    </span>
                  ) : (
                    <span className="font-arcade-mono text-sm text-slate-600">-</span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Footer note & safe inline clear confirmation */}
      <div className="mt-5 border-t-2 border-slate-700/80 pt-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-slate-400">
            {activeLabel} 모드 · 상위 3명만 기록
          </p>

          {entries.length > 0 && !confirmingReset && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => setConfirmingReset(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-red-400 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              기록 비우기
            </button>
          )}
        </div>

        {confirmingReset && (
          <div className="mt-2.5 flex items-center justify-between gap-2 border-2 border-red-500/40 bg-red-950/30 px-3 py-2">
            <span className="text-xs text-red-200">{activeLabel} 랭킹을 삭제할까요?</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="px-2 py-1 text-xs font-medium text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleResetConfirm}
                className="bg-red-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-red-500 cursor-pointer whitespace-nowrap"
              >
                삭제
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
