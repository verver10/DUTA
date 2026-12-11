import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Square, Volume2, VolumeX } from 'lucide-react';
import { GameBoard, HitEffectState } from './components/GameBoard';
import { RankingBoard } from './components/RankingBoard';
import { arcadeSound } from './utils/sound';
import {
  ArcadeStorageState,
  clearDurationRankingInStorage,
  DURATION_OPTIONS,
  DurationOption,
  getBestScoreForDuration,
  loadArcadeStorage,
  recordGameResult,
  saveArcadeStorage,
} from './utils/storage';

type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

interface RoundSummary {
  nickname: string;
  duration: DurationOption;
  score: number;
  bestScore: number;
  rankAchieved: 1 | 2 | 3 | null;
  isNewBest: boolean;
}

const SPAWN_INTERVAL_MS = 800;

export default function App() {
  const [storage, setStorage] = useState<ArcadeStorageState>(() => {
    const loaded = loadArcadeStorage();
    arcadeSound.setMuted(loaded.muted);
    return loaded;
  });

  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [nickname, setNickname] = useState<string>(() => storage.lastNickname);
  const [nicknameError, setNicknameError] = useState<string>('');
  const [selectedDuration, setSelectedDuration] = useState<DurationOption>(30);
  const [rankingTab, setRankingTab] = useState<DurationOption>(30);

  const [timeLeftMs, setTimeLeftMs] = useState<number>(30_000);
  const [score, setScore] = useState<number>(0);
  const [activeHole, setActiveHole] = useState<number | null>(null);
  const [hitHole, setHitHole] = useState<number | null>(null);
  const [hitEffect, setHitEffect] = useState<HitEffectState | null>(null);

  const [roundSummary, setRoundSummary] = useState<RoundSummary | null>(null);
  const [highlightedEntryId, setHighlightedEntryId] = useState<string | null>(null);

  const nicknameInputRef = useRef<HTMLInputElement | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const spawnTimerRef = useRef<number | null>(null);
  const hitClearTimerRef = useRef<number | null>(null);

  const endTimeRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);
  const activeHoleRef = useRef<number | null>(null);
  const moleHitThisTickRef = useRef<boolean>(false);
  const lastCountdownSecRef = useRef<number | null>(null);
  const hitCounterRef = useRef<number>(0);
  const activeDurationRef = useRef<DurationOption>(30);
  const activeNicknameRef = useRef<string>('');
  const storageRef = useRef<ArcadeStorageState>(storage);

  useEffect(() => {
    storageRef.current = storage;
  }, [storage]);

  const clearAllTimers = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (spawnTimerRef.current !== null) {
      window.clearInterval(spawnTimerRef.current);
      spawnTimerRef.current = null;
    }
    if (hitClearTimerRef.current !== null) {
      window.clearTimeout(hitClearTimerRef.current);
      hitClearTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const spawnNextMole = useCallback((playPopSound: boolean) => {
    const prev = activeHoleRef.current;
    let next = Math.floor(Math.random() * 9);
    if (prev !== null && next === prev) {
      next = (next + 1 + Math.floor(Math.random() * 8)) % 9;
    }
    activeHoleRef.current = next;
    moleHitThisTickRef.current = false;
    setActiveHole(next);
    setHitHole(null);

    if (playPopSound) {
      arcadeSound.playMolePop();
    }
  }, []);

  const finishGame = useCallback(() => {
    clearAllTimers();
    activeHoleRef.current = null;
    setActiveHole(null);
    setHitHole(null);
    setTimeLeftMs(0);

    const finalScore = scoreRef.current;
    const dur = activeDurationRef.current;
    const player = activeNicknameRef.current;

    const { nextState, entryId, rankAchieved, isNewBest } = recordGameResult(
      storageRef.current,
      dur,
      player,
      finalScore
    );

    setStorage(nextState);
    setHighlightedEntryId(entryId);
    setRankingTab(dur);
    setRoundSummary({
      nickname: player,
      duration: dur,
      score: finalScore,
      bestScore: getBestScoreForDuration(nextState.rankings, dur),
      rankAchieved,
      isNewBest,
    });
    setPhase('GAME_OVER');

    arcadeSound.playGameOver(isNewBest || rankAchieved === 1);
  }, [clearAllTimers]);

  const startGame = useCallback(() => {
    const trimmed = nickname.trim();
    if (!trimmed) {
      setNicknameError('시작 전에 닉네임을 입력해 주세요.');
      nicknameInputRef.current?.focus();
      return;
    }

    clearAllTimers();
    setNicknameError('');
    setHighlightedEntryId(null);
    setRoundSummary(null);

    const cleanNick = trimmed.slice(0, 12);
    setNickname(cleanNick);

    // Save last used nickname immediately
    const updatedPref: ArcadeStorageState = {
      ...storageRef.current,
      lastNickname: cleanNick,
    };
    saveArcadeStorage(updatedPref);
    setStorage(updatedPref);

    activeDurationRef.current = selectedDuration;
    activeNicknameRef.current = cleanNick;
    scoreRef.current = 0;
    activeHoleRef.current = null;
    moleHitThisTickRef.current = false;
    lastCountdownSecRef.current = null;

    setScore(0);
    setHitEffect(null);
    setTimeLeftMs(selectedDuration * 1000);
    setRankingTab(selectedDuration);
    setPhase('PLAYING');

    arcadeSound.playGameStart();

    // First mole pops immediately so 5초 sprint starts with action
    spawnNextMole(false);

    endTimeRef.current = performance.now() + selectedDuration * 1000;

    spawnTimerRef.current = window.setInterval(() => {
      spawnNextMole(true);
    }, SPAWN_INTERVAL_MS);

    countdownTimerRef.current = window.setInterval(() => {
      const remaining = Math.max(0, endTimeRef.current - performance.now());
      setTimeLeftMs(remaining);

      const ceilSec = Math.ceil(remaining / 1000);
      if (ceilSec >= 1 && ceilSec <= 5 && remaining < selectedDuration * 1000 - 200) {
        if (lastCountdownSecRef.current !== ceilSec) {
          lastCountdownSecRef.current = ceilSec;
          arcadeSound.playCountdownTick();
        }
      }

      if (remaining <= 0) {
        finishGame();
      }
    }, 50);
  }, [clearAllTimers, finishGame, nickname, selectedDuration, spawnNextMole]);

  const stopGameEarly = useCallback(() => {
    clearAllTimers();
    activeHoleRef.current = null;
    setActiveHole(null);
    setHitHole(null);
    setTimeLeftMs(selectedDuration * 1000);
    setScore(0);
    setPhase('TITLE_MENU');
  }, [clearAllTimers, selectedDuration]);

  const handleWhackHole = useCallback((index: number) => {
    if (activeHoleRef.current === index && !moleHitThisTickRef.current) {
      moleHitThisTickRef.current = true;
      activeHoleRef.current = null;
      scoreRef.current += 1;
      setScore(scoreRef.current);
      setActiveHole(null);
      setHitHole(index);

      hitCounterRef.current += 1;
      setHitEffect({ holeIndex: index, key: hitCounterRef.current });

      arcadeSound.playMoleHit();

      if (hitClearTimerRef.current !== null) {
        window.clearTimeout(hitClearTimerRef.current);
      }
      hitClearTimerRef.current = window.setTimeout(() => {
        setHitHole(null);
      }, 210);
    } else {
      arcadeSound.playMiss();
    }
  }, []);

  const handleToggleMute = () => {
    const nextMuted = !storage.muted;
    arcadeSound.setMuted(nextMuted);
    const nextState: ArcadeStorageState = {
      ...storage,
      muted: nextMuted,
    };
    saveArcadeStorage(nextState);
    setStorage(nextState);
  };

  const handleSelectDuration = (dur: DurationOption) => {
    if (phase === 'PLAYING') return;
    setSelectedDuration(dur);
    setRankingTab(dur);
    setTimeLeftMs(dur * 1000);
  };

  const handleClearDuration = (dur: DurationOption) => {
    const nextState = clearDurationRankingInStorage(storage, dur);
    setStorage(nextState);
    if (roundSummary?.duration === dur) {
      setHighlightedEntryId(null);
    }
  };

  const currentBestScore = getBestScoreForDuration(storage.rankings, selectedDuration);
  const liveBestScore = phase === 'PLAYING' ? Math.max(currentBestScore, score) : currentBestScore;

  const isLowTime = phase === 'PLAYING' && timeLeftMs > 0 && timeLeftMs <= 5000;
  const formattedTime =
    phase === 'PLAYING'
      ? `${(timeLeftMs / 1000).toFixed(1)}초`
      : DURATION_OPTIONS.find((d) => d.value === selectedDuration)?.label ?? `${selectedDuration}초`;

  const selectedDurationLabel =
    DURATION_OPTIONS.find((d) => d.value === selectedDuration)?.label ?? `${selectedDuration}초`;

  return (
    <div className="arcade-grid-bg min-h-screen flex flex-col text-slate-100">
      {/* Top Bar Contract: clean single-row brand + single utility control */}
      <header className="border-b-2 border-slate-800 bg-[#0b1120]/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 py-3.5">
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-amber-400 whitespace-nowrap shrink-0">
            두더지 잡기 아케이드
          </h1>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-pressed={storage.muted}
            className="pixel-btn inline-flex items-center gap-2 bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-slate-100 hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            {storage.muted ? (
              <>
                <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span>음소거</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>효과음 켜짐</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Stage */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-start px-4 sm:px-6 py-6 sm:py-8">
        <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
          {/* Left Primary Anchor: Game Cabinet */}
          <section className="pixel-cabinet flex flex-col justify-between bg-[#1e293b] p-4 sm:p-6 lg:col-span-8">
            {/* Top HUD: Time, Current Score, Best Score */}
            <div className="mb-4 grid grid-cols-3 gap-2.5 sm:gap-4">
              <div
                className={`border-2 px-3 py-2.5 sm:px-4 sm:py-3 ${
                  isLowTime
                    ? 'border-red-500 bg-red-950/40'
                    : 'border-slate-700 bg-[#131c2e]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-xs font-medium text-slate-400">
                  <span className="whitespace-nowrap">남은 시간</span>
                  {isLowTime && (
                    <span className="text-[11px] font-bold text-red-400 whitespace-nowrap">
                      마감 임박
                    </span>
                  )}
                </div>
                <div
                  className={`font-arcade-mono mt-1 text-xl sm:text-2xl font-bold ${
                    isLowTime ? 'text-red-400' : 'text-slate-50'
                  }`}
                >
                  {formattedTime}
                </div>
              </div>

              <div className="border-2 border-slate-700 bg-[#131c2e] px-3 py-2.5 sm:px-4 sm:py-3">
                <div className="text-xs font-medium text-slate-400 whitespace-nowrap">
                  현재 점수
                </div>
                <div className="font-arcade-mono mt-1 text-xl sm:text-2xl font-bold text-emerald-400">
                  {score}점
                </div>
              </div>

              <div className="border-2 border-slate-700 bg-[#131c2e] px-3 py-2.5 sm:px-4 sm:py-3">
                <div className="text-xs font-medium text-slate-400 whitespace-nowrap">
                  {selectedDurationLabel} 최고점수
                </div>
                <div className="font-arcade-mono mt-1 text-xl sm:text-2xl font-bold text-amber-400">
                  {liveBestScore}점
                </div>
              </div>
            </div>

            {/* 9-Hole Game Arena */}
            <GameBoard
              isPlaying={phase === 'PLAYING'}
              activeHole={activeHole}
              hitHole={hitHole}
              hitEffect={hitEffect}
              onWhackHole={handleWhackHole}
            />

            {/* Game Result Banner (GAME_OVER) */}
            {phase === 'GAME_OVER' && roundSummary && (
              <div
                className="mt-4 border-2 border-amber-500/70 bg-[#131c2e] px-4 py-3.5"
                role="status"
                aria-live="polite"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-amber-400">
                      <span>게임 종료</span>
                      {roundSummary.isNewBest && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-400">신기록 달성</span>
                        </>
                      )}
                      {roundSummary.rankAchieved && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>TOP {roundSummary.rankAchieved} 진입</span>
                        </>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-slate-200">
                      <span className="font-bold text-white">{roundSummary.nickname}</span> 님,{' '}
                      <span className="font-arcade-mono font-bold text-emerald-400">
                        {roundSummary.score}점
                      </span>{' '}
                      획득
                      {roundSummary.score === 0 && (
                        <span className="text-xs text-slate-400">
                          {' '}
                          (1점 이상 기록 시 랭킹에 등록됩니다)
                        </span>
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={startGame}
                    className="pixel-btn inline-flex items-center gap-2 bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>다시 시작</span>
                  </button>
                </div>
              </div>
            )}

            {/* Pre-game Setup / Live Play Control Bar */}
            {phase === 'PLAYING' ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-2 border-slate-700 bg-[#131c2e] px-4 py-3">
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <span>플레이어</span>
                  <span className="font-bold text-white">{activeNicknameRef.current}</span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span className="text-xs text-slate-400">0.8초마다 두더지 등장</span>
                </div>

                <button
                  type="button"
                  onClick={stopGameEarly}
                  className="pixel-btn inline-flex items-center gap-1.5 bg-slate-700 px-3.5 py-1.5 text-xs font-bold text-slate-100 hover:bg-slate-600 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>중단하기</span>
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  startGame();
                }}
                className="mt-4 border-2 border-slate-700 bg-[#131c2e] p-4"
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
                  {/* Nickname input */}
                  <div className="md:col-span-5">
                    <label
                      htmlFor="player-nickname"
                      className="block text-xs font-bold text-slate-300 mb-1.5"
                    >
                      닉네임 (최대 12자)
                    </label>
                    <input
                      ref={nicknameInputRef}
                      id="player-nickname"
                      type="text"
                      maxLength={12}
                      value={nickname}
                      onChange={(e) => {
                        setNickname(e.target.value);
                        if (nicknameError) setNicknameError('');
                      }}
                      placeholder="닉네임을 입력하세요"
                      className="w-full border-2 border-slate-600 bg-[#0f172a] px-3 py-2 text-sm font-medium text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  {/* Duration selector: strictly 5초, 30초, 1분 */}
                  <div className="md:col-span-4">
                    <span className="block text-xs font-bold text-slate-300 mb-1.5">
                      플레이 시간 선택
                    </span>
                    <div
                      className="grid grid-cols-3 gap-1.5 bg-[#0f172a] p-1 border-2 border-slate-700"
                      role="group"
                      aria-label="플레이 시간 선택"
                    >
                      {DURATION_OPTIONS.map((option) => {
                        const isSelected = selectedDuration === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => handleSelectDuration(option.value)}
                            aria-pressed={isSelected}
                            className={`py-1.5 px-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                              isSelected
                                ? 'bg-amber-500 text-slate-950'
                                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                            }`}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Primary CTA */}
                  <div className="md:col-span-3">
                    <button
                      type="submit"
                      className="pixel-btn flex w-full items-center justify-center gap-2 bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-300"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>게임 시작</span>
                    </button>
                  </div>
                </div>

                {nicknameError ? (
                  <p className="mt-2 text-xs font-medium text-red-400" role="alert">
                    {nicknameError}
                  </p>
                ) : (
                  <p className="mt-2.5 text-xs text-slate-400">
                    0.8초마다 나타나는 두더지를 클릭해 잡으세요 · 시간별 최고점수와 TOP 3가 저장됩니다
                  </p>
                )}
              </form>
            )}
          </section>

          {/* Right Column: Time-Segmented TOP 3 Leaderboard */}
          <div className="lg:col-span-4">
            <RankingBoard
              rankings={storage.rankings}
              activeTab={rankingTab}
              onSelectTab={setRankingTab}
              highlightedEntryId={highlightedEntryId}
              onClearDuration={handleClearDuration}
              disabled={phase === 'PLAYING'}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
