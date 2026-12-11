export type DurationOption = 5 | 30 | 60;

export const DURATION_OPTIONS: { value: DurationOption; label: string }[] = [
  { value: 5, label: '5초' },
  { value: 30, label: '30초' },
  { value: 60, label: '1분' },
];

export interface RankEntry {
  id: string;
  nickname: string;
  score: number;
  achievedAt: number;
}

export type RankingsByDuration = Record<'5' | '30' | '60', RankEntry[]>;

export interface ArcadeStorageState {
  rankings: RankingsByDuration;
  lastNickname: string;
  muted: boolean;
}

const STORAGE_KEY = 'whack_a_mole_arcade_v1';

const DEFAULT_RANKINGS: RankingsByDuration = {
  '5': [],
  '30': [],
  '60': [],
};

const DEFAULT_STORAGE_STATE: ArcadeStorageState = {
  rankings: {
    '5': [],
    '30': [],
    '60': [],
  },
  lastNickname: '',
  muted: false,
};

function sanitizeEntries(raw: unknown): RankEntry[] {
  if (!Array.isArray(raw)) return [];
  const valid: RankEntry[] = [];

  for (const item of raw) {
    if (
      item &&
      typeof item === 'object' &&
      typeof (item as RankEntry).nickname === 'string' &&
      typeof (item as RankEntry).score === 'number' &&
      Number.isFinite((item as RankEntry).score) &&
      (item as RankEntry).score > 0
    ) {
      const entry = item as RankEntry;
      const trimmed = entry.nickname.trim().slice(0, 12);
      if (!trimmed) continue;
      valid.push({
        id: typeof entry.id === 'string' && entry.id ? entry.id : `${entry.achievedAt || Date.now()}-${trimmed}`,
        nickname: trimmed,
        score: Math.floor(entry.score),
        achievedAt: typeof entry.achievedAt === 'number' && Number.isFinite(entry.achievedAt) ? entry.achievedAt : Date.now(),
      });
    }
  }

  return sortAndTrimTop3(valid);
}

export function sortAndTrimTop3(entries: RankEntry[]): RankEntry[] {
  return [...entries]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.achievedAt - b.achievedAt;
    })
    .slice(0, 3);
}

export function loadArcadeStorage(): ArcadeStorageState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        rankings: { '5': [], '30': [], '60': [] },
        lastNickname: '',
        muted: false,
      };
    }

    const parsed = JSON.parse(raw) as Partial<ArcadeStorageState> | null;
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_STORAGE_STATE, rankings: { ...DEFAULT_RANKINGS } };
    }

    const rawRankings = parsed.rankings as Partial<Record<string, unknown>> | undefined;
    return {
      rankings: {
        '5': sanitizeEntries(rawRankings?.['5']),
        '30': sanitizeEntries(rawRankings?.['30']),
        '60': sanitizeEntries(rawRankings?.['60']),
      },
      lastNickname: typeof parsed.lastNickname === 'string' ? parsed.lastNickname.slice(0, 12) : '',
      muted: Boolean(parsed.muted),
    };
  } catch {
    return {
      rankings: { '5': [], '30': [], '60': [] },
      lastNickname: '',
      muted: false,
    };
  }
}

export function saveArcadeStorage(state: ArcadeStorageState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode restrictions gracefully
  }
}

export function getBestScoreForDuration(rankings: RankingsByDuration, duration: DurationOption): number {
  const list = rankings[String(duration) as '5' | '30' | '60'];
  return list[0]?.score ?? 0;
}

export interface RecordResultOutput {
  nextState: ArcadeStorageState;
  entryId: string | null;
  rankAchieved: 1 | 2 | 3 | null;
  isNewBest: boolean;
}

export function recordGameResult(
  current: ArcadeStorageState,
  duration: DurationOption,
  nickname: string,
  score: number
): RecordResultOutput {
  const cleanNick = nickname.trim().slice(0, 12);
  const key = String(duration) as '5' | '30' | '60';
  const prevList = current.rankings[key];
  const prevBest = prevList[0]?.score ?? 0;

  if (score <= 0 || !cleanNick) {
    const nextState: ArcadeStorageState = {
      ...current,
      lastNickname: cleanNick || current.lastNickname,
    };
    saveArcadeStorage(nextState);
    return {
      nextState,
      entryId: null,
      rankAchieved: null,
      isNewBest: false,
    };
  }

  const entryId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const newEntry: RankEntry = {
    id: entryId,
    nickname: cleanNick,
    score,
    achievedAt: Date.now(),
  };

  const nextTop3 = sortAndTrimTop3([...prevList, newEntry]);
  const rankIndex = nextTop3.findIndex((item) => item.id === entryId);
  const rankAchieved = rankIndex >= 0 && rankIndex < 3 ? ((rankIndex + 1) as 1 | 2 | 3) : null;
  const isNewBest = score > prevBest;

  const nextState: ArcadeStorageState = {
    ...current,
    lastNickname: cleanNick,
    rankings: {
      ...current.rankings,
      [key]: nextTop3,
    },
  };

  saveArcadeStorage(nextState);

  return {
    nextState,
    entryId: rankAchieved ? entryId : null,
    rankAchieved,
    isNewBest,
  };
}

export function clearDurationRankingInStorage(
  current: ArcadeStorageState,
  duration: DurationOption
): ArcadeStorageState {
  const key = String(duration) as '5' | '30' | '60';
  const nextState: ArcadeStorageState = {
    ...current,
    rankings: {
      ...current.rankings,
      [key]: [],
    },
  };
  saveArcadeStorage(nextState);
  return nextState;
}
