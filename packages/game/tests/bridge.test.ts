import { describe, expect, it, vi } from 'vitest';
import { BRIDGE_EVENT_NAMES, SCENE_KEYS } from '@neon-veil/shared';
import { GameBridge } from '../src/bridge/GameBridge';

describe('GameBridge', () => {
  it('delivers typed payloads to subscribed handlers and supports unsubscribe', () => {
    const bridge = new GameBridge();
    const onReady = vi.fn();

    const unsubscribe = bridge.on(BRIDGE_EVENT_NAMES.ENGINE_READY, onReady);

    bridge.emit(BRIDGE_EVENT_NAMES.ENGINE_READY, {
      activeScene: SCENE_KEYS.MAIN_MENU,
      status: 'ready',
    });

    expect(onReady).toHaveBeenCalledTimes(1);
    expect(onReady).toHaveBeenCalledWith({
      activeScene: SCENE_KEYS.MAIN_MENU,
      status: 'ready',
    });

    unsubscribe();

    bridge.emit(BRIDGE_EVENT_NAMES.ENGINE_READY, {
      activeScene: SCENE_KEYS.BOOT,
      status: 'booting',
    });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('clears all listeners when clear() is called', () => {
    const bridge = new GameBridge();
    const onSceneChanged = vi.fn();

    bridge.on(BRIDGE_EVENT_NAMES.SCENE_CHANGED, onSceneChanged);
    bridge.clear();

    bridge.emit(BRIDGE_EVENT_NAMES.SCENE_CHANGED, { scene: SCENE_KEYS.PRELOADER });
    expect(onSceneChanged).not.toHaveBeenCalled();
  });
});
