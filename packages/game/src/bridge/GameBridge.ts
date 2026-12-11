import type { BridgeEventMap } from '@neon-veil/shared';

type Listener<T> = (payload: T) => void;

/**
 * Lightweight, framework-agnostic typed event bridge connecting
 * the Phaser 3 engine runtime with the React shell.
 */
export class GameBridge {
  private readonly listeners = new Map<keyof BridgeEventMap, Set<Listener<unknown>>>();

  on<K extends keyof BridgeEventMap>(event: K, handler: Listener<BridgeEventMap[K]>): () => void {
    let bucket = this.listeners.get(event);
    if (!bucket) {
      bucket = new Set();
      this.listeners.set(event, bucket);
    }
    bucket.add(handler as Listener<unknown>);
    return () => this.off(event, handler);
  }

  off<K extends keyof BridgeEventMap>(event: K, handler: Listener<BridgeEventMap[K]>): void {
    const bucket = this.listeners.get(event);
    if (!bucket) {
      return;
    }
    bucket.delete(handler as Listener<unknown>);
    if (bucket.size === 0) {
      this.listeners.delete(event);
    }
  }

  emit<K extends keyof BridgeEventMap>(event: K, payload: BridgeEventMap[K]): void {
    const bucket = this.listeners.get(event);
    if (!bucket) {
      return;
    }
    for (const handler of [...bucket]) {
      (handler as Listener<BridgeEventMap[K]>)(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
