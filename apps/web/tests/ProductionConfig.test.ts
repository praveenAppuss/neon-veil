import { describe, expect, it } from 'vitest';
import { buildMultiplayerWsUrl } from '../src/services/multiplayerConnectionManager';

describe('Stage 18 Production WebSocket & API URL Resolution', () => {
  it('derives wss:// from https:// hosts and supports explicit WS base & relative proxy paths', () => {
    const httpsDerived = buildMultiplayerWsUrl(
      'jwt.token.value',
      undefined,
      'https://neon-veil-api.onrender.com/api/v1',
    );
    expect(httpsDerived).toBe(
      'wss://neon-veil-api.onrender.com/api/v1/multiplayer/ws?token=jwt.token.value',
    );

    const relativeProxy = buildMultiplayerWsUrl(null, 'Vesper', '/api/v1');
    expect(relativeProxy).toContain('/api/v1/multiplayer/ws?callsign=Vesper');
    expect(relativeProxy.startsWith('ws://') || relativeProxy.startsWith('wss://')).toBe(true);
  });
});
