/**
 * Mohadeseh Chess Academy — Real-Time 2-Player Multiplayer (PC & Phone)
 * Zero external dependencies. Implements MQTT 3.1.1 over Secure WebSockets (WSS)
 * with automatic reconnect, broker failover, room handshake, live moves,
 * clocks sync, rematch, draw offers, resign, and quick fun chat reactions.
 */
(function (global) {
  'use strict';

  const BROKERS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt'
  ];

  const TOPIC_PREFIX = 'mohadeseh-chess-academy-v1/room/';

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  function encodeVarInt(num) {
    const out = [];
    let x = num;
    do {
      let byte = x % 128;
      x = Math.floor(x / 128);
      if (x > 0) byte |= 128;
      out.push(byte);
    } while (x > 0);
    return out;
  }

  function encodeUtf8String(str) {
    const bytes = encoder.encode(str);
    const out = new Uint8Array(2 + bytes.length);
    out[0] = (bytes.length >> 8) & 0xff;
    out[1] = bytes.length & 0xff;
    out.set(bytes, 2);
    return out;
  }

  function buildPacket(headerByte, bodyParts) {
    let totalLen = 0;
    for (const p of bodyParts) totalLen += p.length;
    const remLen = encodeVarInt(totalLen);
    const packet = new Uint8Array(1 + remLen.length + totalLen);
    packet[0] = headerByte;
    for (let i = 0; i < remLen.length; i++) packet[1 + i] = remLen[i];
    let offset = 1 + remLen.length;
    for (const p of bodyParts) {
      packet.set(p, offset);
      offset += p.length;
    }
    return packet;
  }

  class OnlineRoomClient {
    constructor(handlers = {}) {
      this.handlers = handlers;
      this.ws = null;
      this.clientId = 'mca_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
      this.roomCode = null;
      this.topic = null;
      this.brokerIdx = 0;
      this.connected = false;
      this.closedByUser = false;
      this.pingTimer = null;
      this.connectTimer = null;
      this.reconnectTimer = null;
      this.packetId = 1;
      this.recvBuf = new Uint8Array(0);
    }

    connect(roomCode) {
      this.disconnect(false);
      this.closedByUser = false;
      this.roomCode = String(roomCode).trim().toUpperCase();
      this.topic = TOPIC_PREFIX + this.roomCode;
      this.brokerIdx = 0;
      this._openSocket();
    }

    _openSocket() {
      if (this.closedByUser) return;
      clearTimeout(this.connectTimer);
      clearTimeout(this.reconnectTimer);
      clearInterval(this.pingTimer);

      const url = BROKERS[this.brokerIdx % BROKERS.length];
      this.recvBuf = new Uint8Array(0);

      try {
        this.ws = new WebSocket(url, ['mqtt']);
        this.ws.binaryType = 'arraybuffer';
      } catch (err) {
        this._handleFail();
        return;
      }

      if (this.handlers.onStatus) this.handlers.onStatus('connecting', url);

      this.connectTimer = setTimeout(() => {
        if (!this.connected && this.ws) {
          try { this.ws.close(); } catch (_) {}
          this._handleFail();
        }
      }, 6500);

      this.ws.onopen = () => {
        // Send MQTT 3.1.1 CONNECT packet
        const protoName = encodeUtf8String('MQTT');
        const flags = new Uint8Array([0x04, 0x02, 0x00, 0x3c]); // v3.1.1, clean session, 60s keepalive
        const cid = encodeUtf8String(this.clientId);
        const pkt = buildPacket(0x10, [protoName, flags, cid]);
        this.ws.send(pkt);
      };

      this.ws.onmessage = ev => {
        const chunk = new Uint8Array(ev.data);
        const merged = new Uint8Array(this.recvBuf.length + chunk.length);
        merged.set(this.recvBuf, 0);
        merged.set(chunk, this.recvBuf.length);
        this.recvBuf = merged;
        this._drainBuffer();
      };

      this.ws.onerror = () => {
        // onclose will trigger failover/reconnect
      };

      this.ws.onclose = () => {
        clearTimeout(this.connectTimer);
        clearInterval(this.pingTimer);
        const wasConnected = this.connected;
        this.connected = false;
        if (this.closedByUser) return;
        if (wasConnected) {
          if (this.handlers.onStatus) this.handlers.onStatus('reconnecting');
          this.reconnectTimer = setTimeout(() => this._openSocket(), 1800);
        } else {
          this._handleFail();
        }
      };
    }

    _handleFail() {
      if (this.closedByUser) return;
      this.brokerIdx++;
      if (this.brokerIdx < BROKERS.length * 2) {
        if (this.handlers.onStatus) this.handlers.onStatus('reconnecting');
        this.reconnectTimer = setTimeout(() => this._openSocket(), 900);
      } else {
        if (this.handlers.onStatus) this.handlers.onStatus('error');
      }
    }

    _drainBuffer() {
      while (this.recvBuf.length >= 2) {
        const header = this.recvBuf[0];
        let mult = 1;
        let remLen = 0;
        let pos = 1;
        let complete = false;

        while (pos < this.recvBuf.length && pos <= 4) {
          const b = this.recvBuf[pos++];
          remLen += (b & 127) * mult;
          mult *= 128;
          if ((b & 128) === 0) { complete = true; break; }
        }
        if (!complete || this.recvBuf.length < pos + remLen) break;

        const body = this.recvBuf.subarray(pos, pos + remLen);
        this.recvBuf = this.recvBuf.subarray(pos + remLen);
        this._handlePacket(header, body);
      }
    }

    _handlePacket(header, body) {
      const type = header >> 4;

      if (type === 2) {
        // CONNACK
        clearTimeout(this.connectTimer);
        if (body.length >= 2 && body[1] === 0) {
          this.connected = true;
          this._subscribe(this.topic);
          this.pingTimer = setInterval(() => {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
              this.ws.send(new Uint8Array([0xc0, 0x00]));
            }
          }, 25000);
        } else {
          this._handleFail();
        }
      } else if (type === 9) {
        // SUBACK — fully ready to communicate!
        if (this.handlers.onStatus) this.handlers.onStatus('connected');
      } else if (type === 3) {
        // PUBLISH
        if (body.length < 2) return;
        const topicLen = (body[0] << 8) | body[1];
        const qos = (header >> 1) & 0x03;
        let offset = 2 + topicLen;
        if (qos > 0) offset += 2; // skip packetId
        if (offset > body.length) return;
        const payloadText = decoder.decode(body.subarray(offset));
        try {
          const msg = JSON.parse(payloadText);
          if (msg && msg.senderId !== this.clientId && this.handlers.onMessage) {
            this.handlers.onMessage(msg);
          }
        } catch (_) {}
      }
    }

    _subscribe(topic) {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const pid = this.packetId++ & 0xffff;
      const pidBytes = new Uint8Array([(pid >> 8) & 0xff, pid & 0xff]);
      const topicBytes = encodeUtf8String(topic);
      const qosByte = new Uint8Array([0x00]);
      const pkt = buildPacket(0x82, [pidBytes, topicBytes, qosByte]);
      this.ws.send(pkt);
    }

    send(payload) {
      if (!this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN || !this.topic) return false;
      const full = { ...payload, senderId: this.clientId, ts: Date.now() };
      const topicBytes = encodeUtf8String(this.topic);
      const dataBytes = encoder.encode(JSON.stringify(full));
      const pkt = buildPacket(0x30, [topicBytes, dataBytes]);
      this.ws.send(pkt);
      return true;
    }

    disconnect(byUser = true) {
      this.closedByUser = byUser;
      clearTimeout(this.connectTimer);
      clearTimeout(this.reconnectTimer);
      clearInterval(this.pingTimer);
      this.connected = false;
      if (this.ws) {
        try {
          if (this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(new Uint8Array([0xe0, 0x00])); // DISCONNECT
          }
          this.ws.close();
        } catch (_) {}
        this.ws = null;
      }
    }
  }

  function generateRoomCode() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  global.ChessAcademy = global.ChessAcademy || {};
  global.ChessAcademy.OnlineRoomClient = OnlineRoomClient;
  global.ChessAcademy.generateRoomCode = generateRoomCode;
})(window);
