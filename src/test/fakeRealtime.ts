import type { RealtimeClient } from '@/core/realtime/realtimeService';

export interface FakeChannel {
  listen: jest.Mock;
  stopListening: jest.Mock;
  /** Déclenche les gestionnaires abonnés à `event`. */
  emit(event: string, payload: unknown): void;
}

export function createFakeRealtimeClient() {
  const channels = new Map<string, FakeChannel>();
  const privateChannel = jest.fn((name: string) => {
    const existing = channels.get(name);
    if (existing) return existing;
    const channel: FakeChannel = {
      listen: jest.fn(),
      stopListening: jest.fn(),
      emit(event, payload) {
        // Comme Echo : tous les abonnés encore actifs sont appelés.
        const stopped = new Set(channel.stopListening.mock.calls.map(([, handler]) => handler));
        for (const [registered, handler] of channel.listen.mock.calls) {
          if (registered === event && !stopped.has(handler)) {
            (handler as (data: unknown) => void)(payload);
          }
        }
      },
    };
    channels.set(name, channel);
    return channel;
  });
  const client: RealtimeClient = {
    echo: { private: privateChannel, leave: jest.fn() },
    connection: { connect: jest.fn(), disconnect: jest.fn() },
  };
  return { client, channels, privateChannel };
}
