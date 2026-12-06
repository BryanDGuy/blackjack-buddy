import { expect, test, vi } from 'vitest';
import { abandonRound, createGame, loadDeal } from './api';

const json = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });

test('abandoning a round the server already finished is not an error', async () => {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(json(201, { gameId: 'g' }))
    .mockResolvedValueOnce(json(409, { code: 'NO_ACTIVE_ROUND' })));

  await createGame();
  await expect(abandonRound()).resolves.toBeUndefined();

  vi.unstubAllGlobals();
});

test('starts a new game when the server has expired the old one', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(json(201, { gameId: 'old' }))
    .mockResolvedValueOnce(json(404))
    .mockResolvedValueOnce(json(404))
    .mockResolvedValueOnce(json(201, { gameId: 'new' }))
    .mockResolvedValueOnce(json(200, { playerCards: ['5', '5'], dealerCards: ['6'], roundState: 'active', outcomes: [] }));
  vi.stubGlobal('fetch', fetchMock);

  await createGame();
  await abandonRound();
  await expect(loadDeal()).resolves.toEqual({ playerCards: ['5', '5'], dealerCards: ['6'], roundState: 'active', outcomes: [] });
  expect(fetchMock).toHaveBeenLastCalledWith('/api/game/new/deal', { method: 'POST' });

  vi.unstubAllGlobals();
});
