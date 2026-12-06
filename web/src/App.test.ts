import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { mount, tick, unmount } from 'svelte';
import App from './App.svelte';

const api = vi.hoisted(() => ({
  loadDeal: vi.fn(),
  makeMove: vi.fn(),
  getHint: vi.fn(),
  abandonRound: vi.fn(),
  getStrategy: vi.fn()
}));
vi.mock('./api', () => api);

const flush = async () => {
  await Promise.resolve();
  await tick();
  await Promise.resolve();
  await tick();
};

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(next => { resolve = next; });
  return { promise, resolve };
};

let apps: ReturnType<typeof mount>[] = [];

const render = () => {
  const target = document.createElement('div');
  apps.push(mount(App, { target }));
  return { target };
};

beforeEach(() => {
  vi.resetAllMocks();
  api.getStrategy.mockResolvedValue({
    dealerCards: ['A', '10', '9', '8', '7', '6', '5', '4', '3', '2'],
    sections: ['Hard Hands', 'Soft Hands', 'Pairs'].map(title => ({
      title,
      rows: [{ label: '17+', decisions: Array<string>(10).fill('HIT') }]
    }))
  });
  document.body.innerHTML = '';
});

afterEach(() => {
  apps.forEach(app => unmount(app));
  apps = [];
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

test('disables decisions and keyboard shortcuts until the current hint resolves', async () => {
  const hint = deferred<string>();
  api.loadDeal.mockResolvedValue({ playerCards: ['10', '6'], dealerCards: ['10'], roundState: 'active', outcomes: [] });
  api.getHint.mockReturnValue(hint.promise);
  const { target } = render();
  await flush();
  const hit = [...target.querySelectorAll('button')].find(button => button.textContent.startsWith('HIT'))!;
  expect(target.querySelector('.next-btn')).toBeNull();
  expect(hit.disabled).toBe(true);
  hit.disabled = false;
  hit.click();
  expect(api.makeMove).not.toHaveBeenCalled();
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'h' }));
  expect(api.makeMove).not.toHaveBeenCalled();
  hint.resolve('HIT');
  await flush();
  expect(hit.disabled).toBe(false);
});

test('uses native disclosures for the hint and strategy tables', async () => {
  api.loadDeal.mockResolvedValue({ playerCards: ['10', '6'], dealerCards: ['10'], roundState: 'active', outcomes: [] });
  api.getHint.mockResolvedValue('HIT');
  const { target } = render();
  await flush();

  const hint = target.querySelector<HTMLDetailsElement>('details.hint-wrap')!;
  const strategy = target.querySelector<HTMLDetailsElement>('details.info-wrap')!;
  const hintSummary = hint.querySelector('summary')!;
  expect(hintSummary.textContent).toBe('?');
  expect(hintSummary.getAttribute('aria-label')).toBe('Show hint');
  expect(hintSummary.textContent).not.toContain('HIT');
  expect(hint.querySelector('.hint-panel')?.textContent).toContain('HIT');
  expect(strategy.querySelector('summary')?.textContent).toBe('i');
  expect(strategy.querySelectorAll('table')).toHaveLength(3);
  expect([...strategy.querySelector('table')!.querySelectorAll('tbody tr:first-child td')].map(td => td.textContent)).toEqual(['17+', ...Array<string>(10).fill('H')]);
  expect(hint.open).toBe(false);
  hint.querySelector('summary')!.click();
  expect(hint.open).toBe(true);

  api.makeMove.mockResolvedValue({ roundState: 'active', activeHand: ['10', '2', '2'], unresolvedHands: [], resolvedHands: [], dealerCards: ['10'], outcomes: [] });
  [...target.querySelectorAll('button')].find(button => button.textContent.startsWith('HIT'))!.click();
  await flush();
  expect(target.querySelector<HTMLDetailsElement>('details.hint-wrap')?.open).toBe(false);
});

test('enforces double and split conditions for buttons and keyboard shortcuts', async () => {
  api.loadDeal.mockResolvedValue({ playerCards: ['10', '6'], dealerCards: ['10'], roundState: 'active', outcomes: [] });
  api.getHint.mockResolvedValue('HIT');
  api.makeMove.mockResolvedValue({ roundState: 'active', activeHand: ['10', '6', '2'], unresolvedHands: [], resolvedHands: [], dealerCards: ['10'], outcomes: [] });
  const { target } = render();
  await flush();
  const buttons = [...target.querySelectorAll('button')];
  const hit = buttons.find(button => button.textContent.startsWith('HIT'))!;
  const double = buttons.find(button => button.textContent.startsWith('DOUBLE DOWN'))!;
  const split = buttons.find(button => button.textContent.startsWith('SPLIT'))!;

  expect(double.disabled).toBe(false);
  expect(split.disabled).toBe(true);
  hit.click();
  await flush();
  expect(double.disabled).toBe(true);
  expect(split.disabled).toBe(true);

  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'p' }));
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd' }));
  expect(api.makeMove).toHaveBeenCalledOnce();
});

test('abandons an active round before dealing after a wrong answer', async () => {
  const abandon = deferred<void>();
  api.loadDeal.mockResolvedValue({ playerCards: ['10', '6'], dealerCards: ['10'], roundState: 'active', outcomes: [] });
  api.getHint.mockResolvedValue('HIT');
  api.makeMove.mockResolvedValue({ roundState: 'active', activeHand: ['10', '6'], unresolvedHands: [], resolvedHands: [], dealerCards: ['10'], outcomes: [] });
  api.abandonRound.mockReturnValue(abandon.promise);
  const { target } = render();
  await flush();
  const stand = [...target.querySelectorAll('button')].find(button => button.textContent.startsWith('STAND'))!;
  stand.click();
  await flush();
  const next = target.querySelector<HTMLButtonElement>('.next-btn')!;
  next.click();
  await flush();
  expect(api.abandonRound).toHaveBeenCalledOnce();
  expect(api.loadDeal).toHaveBeenCalledTimes(1);
  abandon.resolve();
  await flush();
  expect(api.loadDeal).toHaveBeenCalledTimes(2);
});

test('renders every resolved split hand', async () => {
  api.loadDeal.mockResolvedValue({ playerCards: ['8', '8'], dealerCards: ['6'], roundState: 'active', outcomes: [] });
  api.getHint.mockResolvedValue('SPLIT');
  api.makeMove.mockResolvedValue({ roundState: 'complete', activeHand: [], unresolvedHands: [], resolvedHands: [['8', '10'], ['8', '9']], dealerCards: ['6', '10', '2'], outcomes: ['Push', 'Lose'] });
  const { target } = render();
  await flush();
  const split = [...target.querySelectorAll('button')].find(button => button.textContent.startsWith('SPLIT'))!;
  expect(split.disabled).toBe(false);
  split.click();
  await flush();
  expect(target.querySelectorAll('.resolved-hand')).toHaveLength(2);
});

test('does not reuse a stale hint after an equal-key hand', async () => {
  // A late older request is impossible through the public UI: every hand transition
  // requires its current hint to settle. This verifies the closest case: a settled
  // old hint must not enable an equal-key later hand while its fresh hint is pending.
  const freshHint = deferred<string>();
  api.loadDeal.mockResolvedValue({ playerCards: ['10', '6'], dealerCards: ['10'], roundState: 'active', outcomes: [] });
  api.getHint.mockResolvedValueOnce('HIT').mockReturnValueOnce(freshHint.promise);
  api.makeMove.mockResolvedValue({ roundState: 'active', activeHand: ['10', '6'], unresolvedHands: [], resolvedHands: [], dealerCards: ['10'], outcomes: [] });
  const { target } = render();
  await flush();
  const hit = [...target.querySelectorAll('button')].find(button => button.textContent.startsWith('HIT'))!;
  hit.click();
  await flush();
  expect(api.getHint).toHaveBeenCalledTimes(2);
  expect(hit.disabled).toBe(true);
  freshHint.resolve('STAND');
  await flush();
  expect(hit.disabled).toBe(false);
});

test('retries dealing without abandoning again after a post-abandon deal failure', async () => {
  api.loadDeal
    .mockResolvedValueOnce({ playerCards: ['10', '6'], dealerCards: ['10'], roundState: 'active', outcomes: [] })
    .mockRejectedValueOnce(new Error('deal failed'))
    .mockResolvedValueOnce({ playerCards: ['9', '7'], dealerCards: ['10'], roundState: 'active', outcomes: [] });
  api.getHint.mockResolvedValue('HIT');
  api.makeMove.mockResolvedValue({ roundState: 'active', activeHand: ['10', '6'], unresolvedHands: [], resolvedHands: [], dealerCards: ['10'], outcomes: [] });
  api.abandonRound.mockResolvedValue(undefined);
  vi.spyOn(window, 'alert').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const { target } = render();
  await flush();
  [...target.querySelectorAll('button')].find(button => button.textContent.startsWith('STAND'))!.click();
  await flush();
  const next = target.querySelector<HTMLButtonElement>('.next-btn')!;
  next.click();
  await flush();
  next.click();
  await flush();
  expect(api.abandonRound).toHaveBeenCalledOnce();
  expect(api.loadDeal).toHaveBeenCalledTimes(3);
});

test('locks a round with no hint and exposes Next', async () => {
  api.loadDeal.mockResolvedValue({ playerCards: ['10', '6'], dealerCards: ['10'], roundState: 'active', outcomes: [] });
  api.getHint.mockResolvedValue('');
  const { target } = render();
  await flush();
  const hit = [...target.querySelectorAll('button')].find(button => button.textContent.startsWith('HIT'))!;
  const next = target.querySelector<HTMLButtonElement>('.next-btn');
  expect(hit.disabled).toBe(true);
  expect(target.textContent).toContain('Hint unavailable. Start next round.');
  expect(next).not.toBeNull();
});

test('settles a natural blackjack at the deal without scoring it', async () => {
  api.loadDeal.mockResolvedValue({ playerCards: ['A', 'K'], dealerCards: ['9', '7'], roundState: 'complete', outcomes: ['Blackjack'] });
  const { target } = render();
  await flush();
  expect(api.getHint).not.toHaveBeenCalled();
  expect(target.textContent).toContain('Outcome: Blackjack');
  expect(target.querySelector('.next-btn')).not.toBeNull();
  expect(target.querySelector('.stats')?.textContent).toContain('0 TOTAL');
});

test('offers Next after a failed move so the round can be replaced', async () => {
  api.loadDeal.mockResolvedValue({ playerCards: ['10', '6'], dealerCards: ['10'], roundState: 'active', outcomes: [] });
  api.getHint.mockResolvedValue('HIT');
  api.makeMove.mockRejectedValue(new Error('Game not found'));
  const { target } = render();
  await flush();
  [...target.querySelectorAll('button')].find(button => button.textContent.startsWith('HIT'))!.click();
  await flush();
  expect(target.textContent).toContain('Move failed. Start next round.');
  target.querySelector<HTMLButtonElement>('.next-btn')!.click();
  await flush();
  expect(api.abandonRound).toHaveBeenCalledTimes(1);
  expect(api.loadDeal).toHaveBeenCalledTimes(2);
});
