import Peer, { type DataConnection } from 'peerjs';

export interface PeerMessage {
  type: 'GAME_SELECT' | 'MOVE' | 'RESTART' | 'HELLO';
  gameId?: string;
  payload?: unknown;
}

function getOrCreateMyId(): string {
  if (typeof window !== 'undefined') {
    const w = window as unknown as { Telegram?: { WebApp?: { initDataUnsafe?: { user?: { id: number } } } } };
    const tgId = w.Telegram?.WebApp?.initDataUnsafe?.user?.id;
    if (tgId) return String(tgId);

    const saved = localStorage.getItem('tma_my_game_id');
    if (saved) return saved;
    const gen = String(Math.floor(100000 + Math.random() * 900000));
    localStorage.setItem('tma_my_game_id', gen);
    return gen;
  }
  return '100000';
}

const PEER_PREFIX = 'tma-nastolki-';

class PeerSyncManager {
  public myId: string = getOrCreateMyId();
  public peerId: string | null = null;
  public isHost = false; // true = received connection (Player 1), false = initiated connection (Player 2)
  public connected = false;
  public statusText = 'Офлайн';

  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private msgListeners = new Set<(msg: PeerMessage) => void>();
  private stateListeners = new Set<() => void>();

  initPeer() {
    if (this.peer) return;
    try {
      this.peer = new Peer(`${PEER_PREFIX}${this.myId}`);
      this.peer.on('open', () => {
        this.statusText = 'Готов к подключению';
        this.emitState();
      });
      this.peer.on('connection', (incoming) => {
        this.setupConnection(incoming, true);
      });
      this.peer.on('error', (err) => {
        this.statusText = `Ошибка сети: ${err.type}`;
        this.emitState();
      });
    } catch {
      this.statusText = 'Офлайн';
    }
  }

  private setupConnection(conn: DataConnection, asHost: boolean) {
    if (this.conn && this.conn !== conn) {
      try { this.conn.close(); } catch { /* ignore */ }
    }
    this.conn = conn;
    this.isHost = asHost;
    this.peerId = conn.peer.replace(PEER_PREFIX, '');

    const onOpen = () => {
      this.connected = true;
      this.statusText = `Подключён к ${this.peerId}`;
      this.emitState();
      this.send({ type: 'HELLO', payload: { id: this.myId } });
    };

    if (conn.open) {
      onOpen();
    } else {
      conn.on('open', onOpen);
    }

    conn.on('data', (raw) => {
      const msg = raw as PeerMessage;
      this.msgListeners.forEach((cb) => cb(msg));
    });

    conn.on('close', () => {
      this.connected = false;
      this.peerId = null;
      this.conn = null;
      this.statusText = 'Соединение закрыто';
      this.emitState();
    });
  }

  connectToFriend(friendId: string) {
    const clean = friendId.trim();
    if (!clean || clean === this.myId) return;
    if (!this.peer) this.initPeer();
    if (!this.peer) return;

    this.statusText = `Подключение к ${clean}...`;
    this.emitState();

    const conn = this.peer.connect(`${PEER_PREFIX}${clean}`, { reliable: true });
    this.setupConnection(conn, false);
  }

  disconnect() {
    if (this.conn) {
      try { this.conn.close(); } catch { /* ignore */ }
      this.conn = null;
    }
    this.connected = false;
    this.peerId = null;
    this.statusText = 'Готов к подключению';
    this.emitState();
  }

  send(msg: PeerMessage) {
    if (this.conn && this.conn.open) {
      this.conn.send(msg);
    }
  }

  subscribeMessages(cb: (msg: PeerMessage) => void): () => void {
    this.msgListeners.add(cb);
    return () => { this.msgListeners.delete(cb); };
  }

  subscribeState(cb: () => void): () => void {
    this.stateListeners.add(cb);
    return () => { this.stateListeners.delete(cb); };
  }

  private emitState() {
    this.stateListeners.forEach((cb) => cb());
  }
}

export const peerSync = new PeerSyncManager();
