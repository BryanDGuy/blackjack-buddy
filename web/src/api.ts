export interface GameResponse {
  gameId: string;
}

export interface DealResponse {
  playerCards: string[];
  dealerCards: string[];
  roundState: string;
  outcomes: string[];
}

export interface MoveResponse {
  roundState: string;
  activeHand: string[];
  unresolvedHands: string[][];
  resolvedHands: string[][];
  dealerCards: string[];
  outcomes: string[];
}

export interface HintResponse {
  hint: string;
}

export interface ErrorResponse {
  error: string;
  code: string;
}

let gameId: string | null = null;

export async function createGame(): Promise<string> {
  const res = await fetch('/api/game', { method: 'POST' });
  if (!res.ok) {
    const err: ErrorResponse = await res.json();
    throw new Error(err.error || 'Failed to create game');
  }
  const data: GameResponse = await res.json();
  gameId = data.gameId;
  return gameId;
}

export async function loadDeal(): Promise<DealResponse> {
  if (!gameId) {
    await createGame();
  }
  let res = await fetch(`/api/game/${gameId}/deal`, { method: 'POST' });
  if (res.status === 404) {
    // The server drops games idle for 24h; start a fresh one.
    await createGame();
    res = await fetch(`/api/game/${gameId}/deal`, { method: 'POST' });
  }
  if (!res.ok) {
    const err: ErrorResponse = await res.json();
    throw new Error(err.error || 'Failed to load deal');
  }
  return res.json();
}

export async function makeMove(move: string): Promise<MoveResponse> {
  if (!gameId) {
    throw new Error('No active game');
  }
  const res = await fetch(`/api/game/${gameId}/move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ move })
  });
  if (!res.ok) {
    const err: ErrorResponse = await res.json();
    throw new Error(err.error || 'Failed to make move');
  }
  return res.json();
}

export async function abandonRound(): Promise<void> {
  if (!gameId) return;
  const res = await fetch(`/api/game/${gameId}/abandon`, { method: 'POST' });
  // 404: the game expired. 409: the round already ended. Either way there is nothing to abandon.
  if (!res.ok && res.status !== 404 && res.status !== 409) throw new Error('Failed to abandon round');
}

export interface StrategyChart {
  dealerCards: string[];
  sections: { title: string; rows: { label: string; decisions: string[] }[] }[];
}

export async function getStrategy(): Promise<StrategyChart> {
  const res = await fetch('/api/strategy');
  if (!res.ok) throw new Error('Failed to load strategy chart');
  return res.json();
}

export async function getHint(): Promise<string> {
  if (!gameId) {
    return '';
  }
  try {
    const res = await fetch(`/api/game/${gameId}/hint`);
    if (!res.ok) {
      return '';
    }
    const data: HintResponse = await res.json();
    return data.hint || '';
  } catch {
    return '';
  }
}
