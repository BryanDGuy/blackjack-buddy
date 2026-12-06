import { expect, test, vi } from 'vitest';
import { abandonRound, loadDeal } from './api';

const json = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });

test('starts a new game when the server has expired the old one', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(json(201, { gameId: 'old' }))
    .mockResolvedValueOnce(json(200, { playerCards: ['10', '6'], dealerCard: '9' }))
    .mockResolvedValueOnce(json(404))
    .mockResolvedValueOnce(json(404))
    .mockResolvedValueOnce(json(201, { gameId: 'new' }))
    .mockResolvedValueOnce(json(200, { playerCards: ['5', '5'], dealerCard: '6' }));
  vi.stubGlobal('fetch', fetchMock);

  await loadDeal();
  await abandonRound();
  await expect(loadDeal()).resolves.toEqual({ playerCards: ['5', '5'], dealerCard: '6' });
  expect(fetchMock).toHaveBeenLastCalledWith('/api/game/new/deal', { method: 'POST' });

  vi.unstubAllGlobals();
});
