// Local Room & Bluetooth Bridge
// Uses BroadcastChannel for instant multi-tab testing on PC/Browser,
// and exposes a clean interface ready for Android Bluetooth Classic/BLE via Capacitor.

export interface RoomMessage {
  type: 'STATE_SYNC' | 'GAME_SELECT' | 'PLAYER_JOIN' | 'PING' | 'PONG' | 'ACTION';
  senderId: string;
  payload?: unknown;
}

class RoomSyncManager {
  private channel: BroadcastChannel | null = null;
  public roomCode: string | null = null;
  public isHost = false;
  public peerConnected = false;
  public myId = Math.random().toString(36).slice(2, 8).toUpperCase();
  private listeners = new Set<(msg: RoomMessage) => void>();

  createRoom(): string {
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    this.connectToRoom(code, true);
    return code;
  }

  connectToRoom(code: string, asHost = false) {
    this.disconnect();
    this.roomCode = code.trim();
    this.isHost = asHost;
    this.peerConnected = false;

    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(`bt-games-room-${this.roomCode}`);
      this.channel.onmessage = (event: MessageEvent<RoomMessage>) => {
        const msg = event.data;
        if (!msg || msg.senderId === this.myId) return;

        if (msg.type === 'PLAYER_JOIN') {
          this.peerConnected = true;
          this.send('PONG', { from: this.myId });
        } else if (msg.type === 'PONG') {
          this.peerConnected = true;
        }
        this.listeners.forEach((cb) => cb(msg));
      };

      if (!asHost) {
        this.send('PLAYER_JOIN', { from: this.myId });
      }
    }
  }

  disconnect() {
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
    this.roomCode = null;
    this.isHost = false;
    this.peerConnected = false;
  }

  send(type: RoomMessage['type'], payload?: unknown) {
    if (!this.channel) return;
    const msg: RoomMessage = {
      type,
      senderId: this.myId,
      payload,
    };
    this.channel.postMessage(msg);
  }

  subscribe(cb: (msg: RoomMessage) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }
}

export const roomSync = new RoomSyncManager();
