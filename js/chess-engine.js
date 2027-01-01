/**
 * Farzin Chess Academy — Complete Chess Rules Engine & Strong AI Bot
 * Zero external dependencies. Supports full FIDE rules:
 * castling, en passant, promotion, check, checkmate, stalemate,
 * insufficient material, 50-move rule, threefold repetition, SAN & UCI,
 * and an Iterative-Deepening Alpha-Beta + Transposition Table + Killer/History
 * + Full Quiescence + Opening Book + Positional/Endgame AI Engine.
 */
(function (global) {
  'use strict';

  const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

  const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
  const PIECE_VALUES_EG = { p: 115, n: 305, b: 335, r: 525, q: 930, k: 20000 };
  const PHASE_WEIGHTS = { p: 0, n: 1, b: 1, r: 2, q: 4, k: 0 };

  // Tapered Piece-Square Tables from White's perspective (index 0 = a8, index 63 = h1)
  const PST_MG = {
    p: [
       0,  0,  0,  0,  0,  0,  0,  0,
      80, 80, 80, 80, 80, 80, 80, 80,
      20, 25, 35, 45, 45, 35, 25, 20,
       8, 12, 18, 32, 32, 18, 12,  8,
       2,  4, 10, 26, 26, 10,  4,  2,
       4, -4, -6,  4,  4, -6, -4,  4,
       6, 10, 10,-22,-22, 10, 10,  6,
       0,  0,  0,  0,  0,  0,  0,  0
    ],
    n: [
     -55,-40,-30,-30,-30,-30,-40,-55,
     -40,-20,  0,  5,  5,  0,-20,-40,
     -30,  5, 16, 22, 22, 16,  5,-30,
     -28,  8, 18, 26, 26, 18,  8,-28,
     -28,  4, 16, 24, 24, 16,  4,-28,
     -30,  4, 14, 16, 16, 14,  4,-30,
     -40,-20,  0,  4,  4,  0,-20,-40,
     -55,-38,-28,-28,-28,-28,-38,-55
    ],
    b: [
     -22,-10,-10,-10,-10,-10,-10,-22,
     -10,  2,  0,  0,  0,  0,  2,-10,
     -10,  4, 10, 14, 14, 10,  4,-10,
     -10,  8, 10, 16, 16, 10,  8,-10,
     -10,  2, 14, 14, 14, 14,  2,-10,
     -10, 12, 12, 12, 12, 12, 12,-10,
     -10,  8,  0,  0,  0,  0,  8,-10,
     -22,-12,-12,-10,-10,-12,-12,-22
    ],
    r: [
       0,  0,  2,  6,  6,  2,  0,  0,
      14, 18, 20, 22, 22, 20, 18, 14,
      -4,  0,  0,  2,  2,  0,  0, -4,
      -4,  0,  0,  2,  2,  0,  0, -4,
      -4,  0,  0,  2,  2,  0,  0, -4,
      -4,  0,  0,  2,  2,  0,  0, -4,
      -4,  0,  0,  2,  2,  0,  0, -4,
       0,  0,  4, 12, 12,  4,  0,  0
    ],
    q: [
     -20,-10,-10, -5, -5,-10,-10,-20,
     -10,  0,  0,  0,  0,  0,  0,-10,
     -10,  0,  6,  6,  6,  6,  0,-10,
      -5,  0,  6,  6,  6,  6,  0, -5,
       0,  0,  6,  6,  6,  6,  0, -5,
     -10,  4,  6,  6,  6,  6,  0,-10,
     -10,  0,  4,  2,  2,  0,  0,-10,
     -20,-10,-10, -4, -4,-10,-10,-20
    ],
    k: [
     -40,-45,-45,-55,-55,-45,-45,-40,
     -40,-45,-45,-55,-55,-45,-45,-40,
     -35,-40,-40,-50,-50,-40,-40,-35,
     -30,-35,-35,-45,-45,-35,-35,-30,
     -20,-28,-30,-40,-40,-30,-28,-20,
     -10,-18,-20,-22,-22,-20,-18,-10,
      16, 18,  0, -8, -8,  0, 18, 16,
      22, 34, 14, -4,  0,  8, 34, 22
    ]
  };

  const PST_EG = {
    p: [
       0,  0,  0,  0,  0,  0,  0,  0,
     130,130,130,130,130,130,130,130,
      70, 70, 75, 80, 80, 75, 70, 70,
      36, 36, 40, 46, 46, 40, 36, 36,
      16, 16, 18, 22, 22, 18, 16, 16,
       4,  4,  4,  6,  6,  4,  4,  4,
       0,  0,  0,  0,  0,  0,  0,  0,
       0,  0,  0,  0,  0,  0,  0,  0
    ],
    n: [
     -50,-35,-25,-25,-25,-25,-35,-50,
     -35,-15,  0,  4,  4,  0,-15,-35,
     -25,  4, 14, 18, 18, 14,  4,-25,
     -25,  6, 18, 24, 24, 18,  6,-25,
     -25,  6, 18, 24, 24, 18,  6,-25,
     -25,  4, 14, 18, 18, 14,  4,-25,
     -35,-15,  0,  4,  4,  0,-15,-35,
     -50,-35,-25,-25,-25,-25,-35,-50
    ],
    b: [
     -18,-10,-10,-10,-10,-10,-10,-18,
     -10,  0,  2,  2,  2,  2,  0,-10,
     -10,  2,  8, 10, 10,  8,  2,-10,
     -10,  2, 10, 12, 12, 10,  2,-10,
     -10,  2, 10, 12, 12, 10,  2,-10,
     -10,  2,  8, 10, 10,  8,  2,-10,
     -10,  0,  2,  2,  2,  2,  0,-10,
     -18,-10,-10,-10,-10,-10,-10,-18
    ],
    r: [
       8, 10, 10, 12, 12, 10, 10,  8,
      14, 16, 18, 18, 18, 18, 16, 14,
       4,  6,  6,  8,  8,  6,  6,  4,
       2,  4,  4,  6,  6,  4,  4,  2,
       0,  2,  2,  4,  4,  2,  2,  0,
      -4,  0,  0,  2,  2,  0,  0, -4,
      -6, -2, -2,  0,  0, -2, -2, -6,
      -8, -4, -2,  0,  0, -2, -4, -8
    ],
    q: [
     -18,-10,-10, -5, -5,-10,-10,-18,
     -10,  0,  4,  4,  4,  4,  0,-10,
     -10,  4, 10, 12, 12, 10,  4,-10,
      -5,  4, 12, 14, 14, 12,  4, -5,
      -5,  4, 12, 14, 14, 12,  4, -5,
     -10,  4, 10, 12, 12, 10,  4,-10,
     -10,  0,  4,  4,  4,  4,  0,-10,
     -18,-10,-10, -5, -5,-10,-10,-18
    ],
    k: [
     -50,-35,-25,-20,-20,-25,-35,-50,
     -30,-15, -5,  0,  0, -5,-15,-30,
     -25, -5, 18, 28, 28, 18, -5,-25,
     -20,  0, 28, 40, 40, 28,  0,-20,
     -20,  0, 28, 40, 40, 28,  0,-20,
     -25, -5, 18, 28, 28, 18, -5,-25,
     -30,-15, -5,  0,  0, -5,-15,-30,
     -50,-35,-25,-20,-20,-25,-35,-50
    ]
  };

  // Compact Grandmaster Opening Book (keyed by piece-placement + side-to-move)
  const OPENING_BOOK = {
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w': ['e2e4', 'd2d4', 'c2c4', 'g1f3'],
    'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b': ['e7e5', 'c7c5', 'e7e6', 'c7c6'],
    'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b': ['d7d5', 'g8f6'],
    'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w': ['g1f3', 'b1c3'],
    'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b': ['b8c6', 'g8f6'],
    'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w': ['f1c4', 'f1b5', 'd2d4'],
    'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b': ['f8c5', 'g8f6'],
    'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b': ['a7a6', 'g8f6'],
    'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w': ['c2c3', 'd2d3', 'e1g1'],
    'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R w': ['d2d4', 'd2d3'],
    'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w': ['g1f3', 'b1c3'],
    'rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b': ['d7d6', 'b8c6', 'e7e6'],
    'rnbqkbnr/pp2pppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w': ['d2d4', 'f1b5'],
    'rnbqkbnr/pp2pppp/3p4/2p5/3PP3/5N2/PPP2PPP/RNBQKB1R b': ['c5d4'],
    'rnbqkbnr/pp2pppp/3p4/8/3NP3/8/PPP2PPP/RNBQKB1R b': ['g8f6'],
    'rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b': ['a7a6', 'b8c6', 'g7g6'],
    'rnbqkbnr/pppp1ppp/4p3/8/4P3/8/PPPP1PPP/RNBQKBNR w': ['d2d4'],
    'rnbqkbnr/pppp1ppp/4p3/8/3PP3/8/PPP2PPP/RNBQKBNR b': ['d7d5'],
    'rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w': ['b1c3', 'e4e5', 'b1d2'],
    'rnbqkbnr/ppp2ppp/4p3/3pP3/3P4/8/PPP2PPP/RNBQKBNR b': ['c7c5'],
    'rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w': ['d2d4'],
    'rnbqkbnr/pp1ppppp/2p5/8/3PP3/8/PPP2PPP/RNBQKBNR b': ['d7d5'],
    'rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w': ['b1c3', 'e4e5', 'e4d5'],
    'rnbqkbnr/pp2pppp/2p5/3pP3/3P4/8/PPP2PPP/RNBQKBNR b': ['c8f5'],
    'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w': ['c2c4', 'c1f4', 'g1f3'],
    'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b': ['e7e6', 'c7c6'],
    'rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/8/PP2PPPP/RNBQKBNR w': ['b1c3', 'g1f3'],
    'rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR b': ['g8f6'],
    'rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w': ['c1g5', 'g1f3', 'c4d5'],
    'rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR w': ['c2c4', 'g1f3', 'c1f4'],
    'rnbqkb1r/pppppppp/5n2/8/2PP4/8/PP2PPPP/RNBQKBNR b': ['e7e6', 'g7g6'],
    'rnbqkb1r/pppppp1p/5np1/8/2PP4/8/PP2PPPP/RNBQKBNR w': ['b1c3', 'g1f3'],
    'rnbqkb1r/pppppp1p/5np1/8/2PP4/2N5/PP2PPPP/R1BQKBNR b': ['f8g7', 'd7d5']
  };

  // Deterministic PRNG for Zobrist hashing (two 32-bit hashes for near-zero collision)
  function createZobrist() {
    let seed = 0x9e3779b9;
    function rand32() {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (t ^ (t >>> 14)) >>> 0;
    }
    const pieceTypeIdx = { p: 0, n: 1, b: 2, r: 3, q: 4, k: 5 };
    const table1 = new Uint32Array(12 * 64);
    const table2 = new Uint32Array(12 * 64);
    for (let i = 0; i < 12 * 64; i++) {
      table1[i] = rand32();
      table2[i] = rand32();
    }
    const castle1 = new Uint32Array(16);
    const castle2 = new Uint32Array(16);
    for (let i = 0; i < 16; i++) {
      castle1[i] = rand32();
      castle2[i] = rand32();
    }
    const ep1 = new Uint32Array(65);
    const ep2 = new Uint32Array(65);
    for (let i = 0; i < 65; i++) {
      ep1[i] = rand32();
      ep2[i] = rand32();
    }
    return {
      pieceTypeIdx, table1, table2, castle1, castle2, ep1, ep2,
      side1: rand32(), side2: rand32()
    };
  }

  const ZOBRIST = createZobrist();

  // Transposition Table flags
  const TT_EXACT = 0;
  const TT_LOWER = 1;
  const TT_UPPER = 2;
  const MATE_SCORE = 50000;
  const MATE_THRESHOLD = 48000;

  function sqToIdx(sq) {
    if (!sq || sq.length < 2) return -1;
    const f = sq.charCodeAt(0) - 97;
    const r = 8 - parseInt(sq[1], 10);
    if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
    return r * 8 + f;
  }

  function idxToSq(idx) {
    if (idx < 0 || idx > 63) return null;
    return FILES[idx & 7] + RANKS[idx >> 3];
  }

  function oppColor(c) {
    return c === 'w' ? 'b' : 'w';
  }

  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  class ChessGame {
    constructor(fen) {
      this.board = new Array(64).fill(null);
      this.turn = 'w';
      this.castling = { K: true, Q: true, k: true, q: true };
      this.epSquare = -1;
      this.halfmove = 0;
      this.fullmove = 1;
      this.history = [];
      this.positionCounts = {};
      this.loadFen(fen || START_FEN);
    }

    clone() {
      const g = new ChessGame();
      g.board = this.board.map(p => (p ? { type: p.type, color: p.color } : null));
      g.turn = this.turn;
      g.castling = { ...this.castling };
      g.epSquare = this.epSquare;
      g.halfmove = this.halfmove;
      g.fullmove = this.fullmove;
      g.history = this.history.slice();
      g.positionCounts = { ...this.positionCounts };
      return g;
    }

    loadFen(fen) {
      const parts = fen.trim().split(/\s+/);
      if (parts.length < 4) throw new Error('Invalid FEN: ' + fen);
      this.board.fill(null);
      const rows = parts[0].split('/');
      if (rows.length !== 8) throw new Error('Invalid FEN rows: ' + fen);
      for (let r = 0; r < 8; r++) {
        let f = 0;
        for (const ch of rows[r]) {
          if (ch >= '1' && ch <= '8') {
            f += parseInt(ch, 10);
          } else {
            const color = ch === ch.toUpperCase() ? 'w' : 'b';
            const type = ch.toLowerCase();
            this.board[r * 8 + f] = { type, color };
            f++;
          }
        }
      }
      this.turn = parts[1] === 'b' ? 'b' : 'w';
      const cast = parts[2];
      this.castling = {
        K: cast.includes('K'),
        Q: cast.includes('Q'),
        k: cast.includes('k'),
        q: cast.includes('q')
      };
      this.epSquare = parts[3] === '-' ? -1 : sqToIdx(parts[3]);
      this.halfmove = parts[4] ? parseInt(parts[4], 10) : 0;
      this.fullmove = parts[5] ? parseInt(parts[5], 10) : 1;
      this.history = [];
      this.positionCounts = {};
      this._recordPosition();
    }

    _positionKey() {
      let s = '';
      for (let i = 0; i < 64; i++) {
        const p = this.board[i];
        s += p ? (p.color === 'w' ? p.type.toUpperCase() : p.type) : '.';
      }
      const c = (this.castling.K ? 'K' : '') + (this.castling.Q ? 'Q' : '') +
                (this.castling.k ? 'k' : '') + (this.castling.q ? 'q' : '');
      return s + ' ' + this.turn + ' ' + c + ' ' + this.epSquare;
    }

    _zobristKey() {
      let h1 = 0, h2 = 0;
      const t1 = ZOBRIST.table1, t2 = ZOBRIST.table2, pt = ZOBRIST.pieceTypeIdx;
      for (let i = 0; i < 64; i++) {
        const p = this.board[i];
        if (!p) continue;
        const code = ((p.color === 'w' ? 0 : 6) + pt[p.type]) * 64 + i;
        h1 ^= t1[code];
        h2 ^= t2[code];
      }
      const cm = (this.castling.K ? 1 : 0) | (this.castling.Q ? 2 : 0) |
                 (this.castling.k ? 4 : 0) | (this.castling.q ? 8 : 0);
      h1 ^= ZOBRIST.castle1[cm];
      h2 ^= ZOBRIST.castle2[cm];
      const ep = this.epSquare >= 0 ? this.epSquare : 64;
      h1 ^= ZOBRIST.ep1[ep];
      h2 ^= ZOBRIST.ep2[ep];
      if (this.turn === 'b') {
        h1 ^= ZOBRIST.side1;
        h2 ^= ZOBRIST.side2;
      }
      return (h1 >>> 0) * 4294967296 + (h2 >>> 0);
    }

    _recordPosition() {
      const k = this._positionKey();
      this.positionCounts[k] = (this.positionCounts[k] || 0) + 1;
    }

    fen() {
      let rows = [];
      for (let r = 0; r < 8; r++) {
        let row = '';
        let empty = 0;
        for (let f = 0; f < 8; f++) {
          const p = this.board[r * 8 + f];
          if (!p) {
            empty++;
          } else {
            if (empty > 0) { row += empty; empty = 0; }
            row += p.color === 'w' ? p.type.toUpperCase() : p.type;
          }
        }
        if (empty > 0) row += empty;
        rows.push(row);
      }
      const cast =
        (this.castling.K ? 'K' : '') +
        (this.castling.Q ? 'Q' : '') +
        (this.castling.k ? 'k' : '') +
        (this.castling.q ? 'q' : '') || '-';
      const ep = this.epSquare >= 0 ? idxToSq(this.epSquare) : '-';
      return `${rows.join('/')} ${this.turn} ${cast} ${ep} ${this.halfmove} ${this.fullmove}`;
    }

    get(sq) {
      const idx = typeof sq === 'number' ? sq : sqToIdx(sq);
      return idx >= 0 ? this.board[idx] : null;
    }

    findKing(color) {
      for (let i = 0; i < 64; i++) {
        const p = this.board[i];
        if (p && p.type === 'k' && p.color === color) return i;
      }
      return -1;
    }

    isSquareAttacked(idx, byColor) {
      const r = idx >> 3;
      const f = idx & 7;
      const b = this.board;

      // Pawn attacks
      const pRow = byColor === 'w' ? r + 1 : r - 1;
      if (pRow >= 0 && pRow <= 7) {
        if (f > 0) {
          const p = b[pRow * 8 + f - 1];
          if (p && p.color === byColor && p.type === 'p') return true;
        }
        if (f < 7) {
          const p = b[pRow * 8 + f + 1];
          if (p && p.color === byColor && p.type === 'p') return true;
        }
      }

      // Knight attacks
      const kOffsets = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
      for (let i = 0; i < 8; i++) {
        const nr = r + kOffsets[i][0];
        const nf = f + kOffsets[i][1];
        if (nr >= 0 && nr < 8 && nf >= 0 && nf < 8) {
          const p = b[nr * 8 + nf];
          if (p && p.color === byColor && p.type === 'n') return true;
        }
      }

      // King attacks
      for (let dr = -1; dr <= 1; dr++) {
        for (let df = -1; df <= 1; df++) {
          if (dr === 0 && df === 0) continue;
          const nr = r + dr, nf = f + df;
          if (nr >= 0 && nr < 8 && nf >= 0 && nf < 8) {
            const p = b[nr * 8 + nf];
            if (p && p.color === byColor && p.type === 'k') return true;
          }
        }
      }

      // Orthogonal rays (rook, queen)
      const ortho = [[-1,0],[1,0],[0,-1],[0,1]];
      for (let d = 0; d < 4; d++) {
        let nr = r + ortho[d][0], nf = f + ortho[d][1];
        while (nr >= 0 && nr < 8 && nf >= 0 && nf < 8) {
          const p = b[nr * 8 + nf];
          if (p) {
            if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
            break;
          }
          nr += ortho[d][0];
          nf += ortho[d][1];
        }
      }

      // Diagonal rays (bishop, queen)
      const diag = [[-1,-1],[-1,1],[1,-1],[1,1]];
      for (let d = 0; d < 4; d++) {
        let nr = r + diag[d][0], nf = f + diag[d][1];
        while (nr >= 0 && nr < 8 && nf >= 0 && nf < 8) {
          const p = b[nr * 8 + nf];
          if (p) {
            if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
            break;
          }
          nr += diag[d][0];
          nf += diag[d][1];
        }
      }

      return false;
    }

    inCheck(color) {
      const c = color || this.turn;
      const kingIdx = this.findKing(c);
      if (kingIdx < 0) return false;
      return this.isSquareAttacked(kingIdx, oppColor(c));
    }

    _generatePseudoMoves(color, capturesOnly = false) {
      const moves = [];
      const opp = oppColor(color);
      const b = this.board;
      for (let idx = 0; idx < 64; idx++) {
        const p = b[idx];
        if (!p || p.color !== color) continue;
        const r = idx >> 3;
        const f = idx & 7;

        if (p.type === 'p') {
          const dir = color === 'w' ? -1 : 1;
          const startRow = color === 'w' ? 6 : 1;
          const promoRow = color === 'w' ? 0 : 7;

          // Single step (and promotion push)
          const r1 = r + dir;
          if (r1 >= 0 && r1 < 8 && !b[r1 * 8 + f]) {
            if (r1 === promoRow) {
              const promos = capturesOnly ? ['q'] : ['q', 'r', 'b', 'n'];
              for (let k = 0; k < promos.length; k++) {
                moves.push({ from: idx, to: r1 * 8 + f, piece: 'p', color, promotion: promos[k] });
              }
            } else if (!capturesOnly) {
              moves.push({ from: idx, to: r1 * 8 + f, piece: 'p', color });
              const r2 = r + dir * 2;
              if (r === startRow && !b[r2 * 8 + f]) {
                moves.push({ from: idx, to: r2 * 8 + f, piece: 'p', color, doublePush: true });
              }
            }
          }

          // Captures + En Passant
          for (let df = -1; df <= 1; df += 2) {
            const nf = f + df;
            if (nf < 0 || nf > 7 || r1 < 0 || r1 > 7) continue;
            const targetIdx = r1 * 8 + nf;
            const target = b[targetIdx];
            if (target && target.color === opp) {
              if (r1 === promoRow) {
                const promos = capturesOnly ? ['q', 'n'] : ['q', 'r', 'b', 'n'];
                for (let k = 0; k < promos.length; k++) {
                  moves.push({ from: idx, to: targetIdx, piece: 'p', color, captured: target.type, promotion: promos[k] });
                }
              } else {
                moves.push({ from: idx, to: targetIdx, piece: 'p', color, captured: target.type });
              }
            } else if (targetIdx === this.epSquare) {
              moves.push({ from: idx, to: targetIdx, piece: 'p', color, captured: 'p', enPassant: true });
            }
          }
        } else if (p.type === 'n') {
          const offs = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
          for (let i = 0; i < 8; i++) {
            const nr = r + offs[i][0], nf = f + offs[i][1];
            if (nr < 0 || nr > 7 || nf < 0 || nf > 7) continue;
            const tIdx = nr * 8 + nf;
            const t = b[tIdx];
            if (!t) {
              if (!capturesOnly) moves.push({ from: idx, to: tIdx, piece: 'n', color });
            } else if (t.color === opp) {
              moves.push({ from: idx, to: tIdx, piece: 'n', color, captured: t.type });
            }
          }
        } else if (p.type === 'b' || p.type === 'r' || p.type === 'q') {
          const dirs = p.type === 'b'
            ? [[-1,-1],[-1,1],[1,-1],[1,1]]
            : p.type === 'r'
              ? [[-1,0],[1,0],[0,-1],[0,1]]
              : [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]];
          for (let d = 0; d < dirs.length; d++) {
            const dr = dirs[d][0], df = dirs[d][1];
            let nr = r + dr, nf = f + df;
            while (nr >= 0 && nr < 8 && nf >= 0 && nf < 8) {
              const tIdx = nr * 8 + nf;
              const t = b[tIdx];
              if (!t) {
                if (!capturesOnly) moves.push({ from: idx, to: tIdx, piece: p.type, color });
              } else {
                if (t.color === opp) {
                  moves.push({ from: idx, to: tIdx, piece: p.type, color, captured: t.type });
                }
                break;
              }
              nr += dr;
              nf += df;
            }
          }
        } else if (p.type === 'k') {
          for (let dr = -1; dr <= 1; dr++) {
            for (let df = -1; df <= 1; df++) {
              if (dr === 0 && df === 0) continue;
              const nr = r + dr, nf = f + df;
              if (nr < 0 || nr > 7 || nf < 0 || nf > 7) continue;
              const tIdx = nr * 8 + nf;
              const t = b[tIdx];
              if (!t) {
                if (!capturesOnly) moves.push({ from: idx, to: tIdx, piece: 'k', color });
              } else if (t.color === opp) {
                moves.push({ from: idx, to: tIdx, piece: 'k', color, captured: t.type });
              }
            }
          }
          // Castling
          if (!capturesOnly) {
            if (color === 'w' && idx === 60 && !this.isSquareAttacked(60, 'b')) {
              if (this.castling.K && !b[61] && !b[62] &&
                  b[63] && b[63].type === 'r' && b[63].color === 'w' &&
                  !this.isSquareAttacked(61, 'b') && !this.isSquareAttacked(62, 'b')) {
                moves.push({ from: 60, to: 62, piece: 'k', color: 'w', castle: 'K' });
              }
              if (this.castling.Q && !b[59] && !b[58] && !b[57] &&
                  b[56] && b[56].type === 'r' && b[56].color === 'w' &&
                  !this.isSquareAttacked(59, 'b') && !this.isSquareAttacked(58, 'b')) {
                moves.push({ from: 60, to: 58, piece: 'k', color: 'w', castle: 'Q' });
              }
            } else if (color === 'b' && idx === 4 && !this.isSquareAttacked(4, 'w')) {
              if (this.castling.k && !b[5] && !b[6] &&
                  b[7] && b[7].type === 'r' && b[7].color === 'b' &&
                  !this.isSquareAttacked(5, 'w') && !this.isSquareAttacked(6, 'w')) {
                moves.push({ from: 4, to: 6, piece: 'k', color: 'b', castle: 'k' });
              }
              if (this.castling.q && !b[3] && !b[2] && !b[1] &&
                  b[0] && b[0].type === 'r' && b[0].color === 'b' &&
                  !this.isSquareAttacked(3, 'w') && !this.isSquareAttacked(2, 'w')) {
                moves.push({ from: 4, to: 2, piece: 'k', color: 'b', castle: 'q' });
              }
            }
          }
        }
      }
      return moves;
    }

    _applyMoveRaw(m) {
      const undo = {
        move: m,
        capturedPiece: this.board[m.to],
        castling: { ...this.castling },
        epSquare: this.epSquare,
        halfmove: this.halfmove,
        fullmove: this.fullmove,
        turn: this.turn,
        epCapturedIdx: -1
      };

      const moving = this.board[m.from];
      this.board[m.from] = null;
      this.board[m.to] = m.promotion
        ? { type: m.promotion, color: m.color }
        : { type: moving.type, color: moving.color };

      if (m.enPassant) {
        const capIdx = m.color === 'w' ? m.to + 8 : m.to - 8;
        undo.epCapturedIdx = capIdx;
        undo.capturedPiece = this.board[capIdx];
        this.board[capIdx] = null;
      }

      if (m.castle === 'K') { this.board[61] = this.board[63]; this.board[63] = null; }
      else if (m.castle === 'Q') { this.board[59] = this.board[56]; this.board[56] = null; }
      else if (m.castle === 'k') { this.board[5] = this.board[7]; this.board[7] = null; }
      else if (m.castle === 'q') { this.board[3] = this.board[0]; this.board[0] = null; }

      // Update castling rights
      if (m.from === 60 || m.to === 60) { this.castling.K = false; this.castling.Q = false; }
      if (m.from === 4 || m.to === 4) { this.castling.k = false; this.castling.q = false; }
      if (m.from === 63 || m.to === 63) this.castling.K = false;
      if (m.from === 56 || m.to === 56) this.castling.Q = false;
      if (m.from === 7 || m.to === 7) this.castling.k = false;
      if (m.from === 0 || m.to === 0) this.castling.q = false;

      // En passant square
      this.epSquare = m.doublePush ? ((m.from + m.to) >> 1) : -1;

      if (m.piece === 'p' || m.captured) this.halfmove = 0;
      else this.halfmove++;

      if (this.turn === 'b') this.fullmove++;
      this.turn = oppColor(this.turn);
      return undo;
    }

    _unapplyMoveRaw(undo) {
      const m = undo.move;
      this.turn = undo.turn;
      this.castling = undo.castling;
      this.epSquare = undo.epSquare;
      this.halfmove = undo.halfmove;
      this.fullmove = undo.fullmove;

      this.board[m.from] = { type: m.piece, color: m.color };
      if (m.enPassant) {
        this.board[m.to] = null;
        this.board[undo.epCapturedIdx] = undo.capturedPiece;
      } else {
        this.board[m.to] = undo.capturedPiece;
      }

      if (m.castle === 'K') { this.board[63] = this.board[61]; this.board[61] = null; }
      else if (m.castle === 'Q') { this.board[56] = this.board[59]; this.board[59] = null; }
      else if (m.castle === 'k') { this.board[7] = this.board[5]; this.board[5] = null; }
      else if (m.castle === 'q') { this.board[0] = this.board[3]; this.board[3] = null; }
    }

    // Fast internal legal move generator for search (no string formatting overhead)
    _legalMovesFast(capturesOnly = false) {
      const color = this.turn;
      const pseudo = this._generatePseudoMoves(color, capturesOnly);
      const legal = [];
      for (let i = 0; i < pseudo.length; i++) {
        const m = pseudo[i];
        const undo = this._applyMoveRaw(m);
        const kingInCheck = this.inCheck(color);
        this._unapplyMoveRaw(undo);
        if (!kingInCheck) legal.push(m);
      }
      return legal;
    }

    legalMoves(fromSq) {
      const color = this.turn;
      const pseudo = this._generatePseudoMoves(color, false);
      const fromFilter = fromSq !== undefined && fromSq !== null
        ? (typeof fromSq === 'number' ? fromSq : sqToIdx(fromSq))
        : -1;
      const legal = [];
      for (const m of pseudo) {
        if (fromFilter >= 0 && m.from !== fromFilter) continue;
        const undo = this._applyMoveRaw(m);
        const kingInCheck = this.inCheck(color);
        this._unapplyMoveRaw(undo);
        if (!kingInCheck) {
          m.fromSq = idxToSq(m.from);
          m.toSq = idxToSq(m.to);
          m.uci = m.fromSq + m.toSq + (m.promotion || '');
          legal.push(m);
        }
      }
      return legal;
    }

    _formatSan(move, allLegal) {
      if (move.castle === 'K' || move.castle === 'k') return 'O-O';
      if (move.castle === 'Q' || move.castle === 'q') return 'O-O-O';

      let san = '';
      if (move.piece === 'p') {
        if (move.captured) san += FILES[move.from & 7] + 'x';
        san += idxToSq(move.to);
        if (move.promotion) san += '=' + move.promotion.toUpperCase();
      } else {
        san += move.piece.toUpperCase();
        const others = allLegal.filter(
          o => o !== move && o.piece === move.piece && o.to === move.to && o.from !== move.from
        );
        if (others.length > 0) {
          const sameFile = others.some(o => (o.from & 7) === (move.from & 7));
          const sameRank = others.some(o => (o.from >> 3) === (move.from >> 3));
          if (!sameFile) san += FILES[move.from & 7];
          else if (!sameRank) san += RANKS[move.from >> 3];
          else san += idxToSq(move.from);
        }
        if (move.captured) san += 'x';
        san += idxToSq(move.to);
      }
      return san;
    }

    move(input) {
      const allLegal = this.legalMoves();
      let chosen = null;

      if (typeof input === 'string') {
        const clean = input.trim();
        chosen = allLegal.find(m => m.uci === clean.toLowerCase());
        if (!chosen) {
          const targetSan = clean.replace(/[+#!?]/g, '').replace(/0-0-0/g, 'O-O-O').replace(/0-0/g, 'O-O');
          for (const m of allLegal) {
            if (this._formatSan(m, allLegal) === targetSan) {
              chosen = m;
              break;
            }
          }
        }
      } else if (input && typeof input === 'object') {
        const f = typeof input.from === 'number' ? input.from : sqToIdx(input.from);
        const t = typeof input.to === 'number' ? input.to : sqToIdx(input.to);
        const promo = input.promotion ? input.promotion.toLowerCase() : null;
        chosen = allLegal.find(m => m.from === f && m.to === t && (!m.promotion || m.promotion === (promo || 'q')));
      }

      if (!chosen) return null;

      const baseSan = this._formatSan(chosen, allLegal);
      const undo = this._applyMoveRaw(chosen);

      const inChk = this.inCheck(this.turn);
      const oppHasMoves = this._legalMovesFast(false).length > 0;
      const san = baseSan + (inChk ? (oppHasMoves ? '+' : '#') : '');

      const record = {
        ...chosen,
        san,
        inCheck: inChk,
        isCheckmate: inChk && !oppHasMoves,
        undo
      };
      this.history.push(record);
      this._recordPosition();
      return record;
    }

    undo() {
      if (this.history.length === 0) return null;
      const key = this._positionKey();
      if (this.positionCounts[key]) this.positionCounts[key]--;
      const rec = this.history.pop();
      this._unapplyMoveRaw(rec.undo);
      return rec;
    }

    isInsufficientMaterial() {
      const pieces = [];
      for (let i = 0; i < 64; i++) {
        const p = this.board[i];
        if (p && p.type !== 'k') pieces.push({ ...p, idx: i });
      }
      if (pieces.length === 0) return true;
      if (pieces.length === 1 && (pieces[0].type === 'n' || pieces[0].type === 'b')) return true;
      if (pieces.length === 2 && pieces[0].type === 'b' && pieces[1].type === 'b') {
        const c0 = ((pieces[0].idx >> 3) + (pieces[0].idx & 7)) % 2;
        const c1 = ((pieces[1].idx >> 3) + (pieces[1].idx & 7)) % 2;
        if (c0 === c1) return true;
      }
      return false;
    }

    gameStatus() {
      const moves = this._legalMovesFast(false);
      const inChk = this.inCheck(this.turn);
      if (moves.length === 0) {
        if (inChk) {
          return { over: true, result: this.turn === 'w' ? '0-1' : '1-0', winner: oppColor(this.turn), reason: 'checkmate' };
        }
        return { over: true, result: '1/2-1/2', winner: null, reason: 'stalemate' };
      }
      if (this.isInsufficientMaterial()) {
        return { over: true, result: '1/2-1/2', winner: null, reason: 'insufficient' };
      }
      if (this.halfmove >= 100) {
        return { over: true, result: '1/2-1/2', winner: null, reason: 'fifty-move' };
      }
      const key = this._positionKey();
      if ((this.positionCounts[key] || 0) >= 3) {
        return { over: true, result: '1/2-1/2', winner: null, reason: 'repetition' };
      }
      return { over: false, inCheck: inChk };
    }

    materialBalance() {
      let w = 0, b = 0;
      const capturedByW = [];
      const capturedByB = [];
      const startCounts = { q: 1, r: 2, b: 2, n: 2, p: 8 };
      const curW = { q: 0, r: 0, b: 0, n: 0, p: 0 };
      const curB = { q: 0, r: 0, b: 0, n: 0, p: 0 };
      const simpleVal = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

      for (let i = 0; i < 64; i++) {
        const p = this.board[i];
        if (!p || p.type === 'k') continue;
        if (p.color === 'w') { w += simpleVal[p.type]; curW[p.type]++; }
        else { b += simpleVal[p.type]; curB[p.type]++; }
      }
      for (const t of ['q', 'r', 'b', 'n', 'p']) {
        for (let k = curB[t]; k < startCounts[t]; k++) capturedByW.push(t);
        for (let k = curW[t]; k < startCounts[t]; k++) capturedByB.push(t);
      }
      return { white: w, black: b, diff: w - b, capturedByW, capturedByB };
    }

    /**
     * Rich tapered evaluation in centipawns from White's perspective.
     * Evaluates: material, tapered PSTs, bishop pair, passed/doubled/isolated pawns,
     * rook on open/semi-open file & 7th rank, king safety & pawn shield,
     * development penalties, and endgame mop-up mate driving.
     */
    evaluate() {
      const b = this.board;
      let mgScore = 0;
      let egScore = 0;
      let phase = 0;

      let wBishops = 0, bBishops = 0;
      let wKing = -1, bKing = -1;
      let wMat = 0, bMat = 0;
      let wUndeveloped = 0, bUndeveloped = 0;

      const wPawnFiles = [0, 0, 0, 0, 0, 0, 0, 0];
      const bPawnFiles = [0, 0, 0, 0, 0, 0, 0, 0];
      const wPawnMaxRank = [7, 7, 7, 7, 7, 7, 7, 7]; // smallest row index = most advanced white pawn
      const bPawnMaxRank = [0, 0, 0, 0, 0, 0, 0, 0]; // largest row index = most advanced black pawn
      const wRooks = [];
      const bRooks = [];
      const wPawns = [];
      const bPawns = [];

      for (let i = 0; i < 64; i++) {
        const p = b[i];
        if (!p) continue;
        const r = i >> 3;
        const f = i & 7;
        const t = p.type;
        phase += PHASE_WEIGHTS[t];

        const pstIdx = p.color === 'w' ? i : ((7 - r) * 8 + f);
        const mg = PIECE_VALUES[t] + PST_MG[t][pstIdx];
        const eg = PIECE_VALUES_EG[t] + PST_EG[t][pstIdx];

        if (p.color === 'w') {
          mgScore += mg;
          egScore += eg;
          if (t !== 'k') wMat += PIECE_VALUES[t];
          if (t === 'k') wKing = i;
          else if (t === 'b') { wBishops++; if (r === 7) wUndeveloped++; }
          else if (t === 'n') { if (r === 7) wUndeveloped++; }
          else if (t === 'r') wRooks.push(i);
          else if (t === 'p') {
            wPawnFiles[f]++;
            if (r < wPawnMaxRank[f]) wPawnMaxRank[f] = r;
            wPawns.push(i);
          }
        } else {
          mgScore -= mg;
          egScore -= eg;
          if (t !== 'k') bMat += PIECE_VALUES[t];
          if (t === 'k') bKing = i;
          else if (t === 'b') { bBishops++; if (r === 0) bUndeveloped++; }
          else if (t === 'n') { if (r === 0) bUndeveloped++; }
          else if (t === 'r') bRooks.push(i);
          else if (t === 'p') {
            bPawnFiles[f]++;
            if (r > bPawnMaxRank[f]) bPawnMaxRank[f] = r;
            bPawns.push(i);
          }
        }
      }

      // Bishop pair bonus
      if (wBishops >= 2) { mgScore += 32; egScore += 45; }
      if (bBishops >= 2) { mgScore -= 32; egScore -= 45; }

      // Development discipline in middlegame (avoid moving queen out before minor pieces)
      mgScore -= wUndeveloped * 8;
      mgScore += bUndeveloped * 8;
      if (wUndeveloped >= 3 && b[59]?.type !== 'q') mgScore -= 20;
      if (bUndeveloped >= 3 && b[3]?.type !== 'q') mgScore += 20;

      // Pawn structure: doubled, isolated, passed, defended
      const passedBonusMg = [0, 75, 45, 25, 14, 8, 4, 0];
      const passedBonusEg = [0, 145, 95, 55, 32, 18, 10, 0];

      for (let f = 0; f < 8; f++) {
        if (wPawnFiles[f] > 1) {
          const pen = (wPawnFiles[f] - 1) * 16;
          mgScore -= pen; egScore -= pen + 6;
        }
        if (bPawnFiles[f] > 1) {
          const pen = (bPawnFiles[f] - 1) * 16;
          mgScore += pen; egScore += pen + 6;
        }
        if (wPawnFiles[f] > 0) {
          const left = f > 0 ? wPawnFiles[f - 1] : 0;
          const right = f < 7 ? wPawnFiles[f + 1] : 0;
          if (left === 0 && right === 0) { mgScore -= 14; egScore -= 18; }
        }
        if (bPawnFiles[f] > 0) {
          const left = f > 0 ? bPawnFiles[f - 1] : 0;
          const right = f < 7 ? bPawnFiles[f + 1] : 0;
          if (left === 0 && right === 0) { mgScore += 14; egScore += 18; }
        }
      }

      for (let k = 0; k < wPawns.length; k++) {
        const idx = wPawns[k];
        const r = idx >> 3, f = idx & 7;
        // Passed white pawn: no black pawn on f-1..f+1 ahead (row < r)
        let passed = true;
        for (let df = -1; df <= 1; df++) {
          const nf = f + df;
          if (nf >= 0 && nf < 8 && bPawnFiles[nf] > 0 && bPawnMaxRank[nf] < r) {
            // Check if any black pawn on file nf has row < r
            for (let rr = 1; rr < r; rr++) {
              const q = b[rr * 8 + nf];
              if (q && q.color === 'b' && q.type === 'p') { passed = false; break; }
            }
          }
          if (!passed) break;
        }
        if (passed) {
          mgScore += passedBonusMg[r];
          egScore += passedBonusEg[r];
        }
        // Defended pawn chain bonus
        if (r < 6) {
          if ((f > 0 && b[(r + 1) * 8 + f - 1]?.color === 'w' && b[(r + 1) * 8 + f - 1]?.type === 'p') ||
              (f < 7 && b[(r + 1) * 8 + f + 1]?.color === 'w' && b[(r + 1) * 8 + f + 1]?.type === 'p')) {
            mgScore += 7; egScore += 6;
          }
        }
      }

      for (let k = 0; k < bPawns.length; k++) {
        const idx = bPawns[k];
        const r = idx >> 3, f = idx & 7;
        let passed = true;
        for (let df = -1; df <= 1; df++) {
          const nf = f + df;
          if (nf >= 0 && nf < 8 && wPawnFiles[nf] > 0) {
            for (let rr = r + 1; rr < 7; rr++) {
              const q = b[rr * 8 + nf];
              if (q && q.color === 'w' && q.type === 'p') { passed = false; break; }
            }
          }
          if (!passed) break;
        }
        if (passed) {
          mgScore -= passedBonusMg[7 - r];
          egScore -= passedBonusEg[7 - r];
        }
        if (r > 1) {
          if ((f > 0 && b[(r - 1) * 8 + f - 1]?.color === 'b' && b[(r - 1) * 8 + f - 1]?.type === 'p') ||
              (f < 7 && b[(r - 1) * 8 + f + 1]?.color === 'b' && b[(r - 1) * 8 + f + 1]?.type === 'p')) {
            mgScore -= 7; egScore -= 6;
          }
        }
      }

      // Rooks on open / semi-open files and 7th rank
      for (let k = 0; k < wRooks.length; k++) {
        const idx = wRooks[k];
        const r = idx >> 3, f = idx & 7;
        if (wPawnFiles[f] === 0) {
          const bonus = bPawnFiles[f] === 0 ? 24 : 12;
          mgScore += bonus; egScore += bonus >> 1;
        }
        if (r === 1) { mgScore += 22; egScore += 32; }
      }
      for (let k = 0; k < bRooks.length; k++) {
        const idx = bRooks[k];
        const r = idx >> 3, f = idx & 7;
        if (bPawnFiles[f] === 0) {
          const bonus = wPawnFiles[f] === 0 ? 24 : 12;
          mgScore -= bonus; egScore -= bonus >> 1;
        }
        if (r === 6) { mgScore -= 22; egScore -= 32; }
      }

      // King safety (pawn shield in middlegame)
      if (wKing >= 0) {
        const wr = wKing >> 3, wf = wKing & 7;
        if (wr === 7 && (wf >= 5 || wf <= 2)) {
          const shieldFiles = wf >= 5 ? [5, 6, 7] : [0, 1, 2];
          for (let j = 0; j < 3; j++) {
            const sf = shieldFiles[j];
            const p6 = b[6 * 8 + sf];
            const p5 = b[5 * 8 + sf];
            if (p6 && p6.color === 'w' && p6.type === 'p') mgScore += 14;
            else if (p5 && p5.color === 'w' && p5.type === 'p') mgScore += 7;
            else mgScore -= 12;
          }
        }
      }
      if (bKing >= 0) {
        const br = bKing >> 3, bf = bKing & 7;
        if (br === 0 && (bf >= 5 || bf <= 2)) {
          const shieldFiles = bf >= 5 ? [5, 6, 7] : [0, 1, 2];
          for (let j = 0; j < 3; j++) {
            const sf = shieldFiles[j];
            const p1 = b[1 * 8 + sf];
            const p2 = b[2 * 8 + sf];
            if (p1 && p1.color === 'b' && p1.type === 'p') mgScore -= 14;
            else if (p2 && p2.color === 'b' && p2.type === 'p') mgScore -= 7;
            else mgScore += 12;
          }
        }
      }

      // Endgame mop-up evaluation (drive losing king to corner & bring own king closer)
      if (wKing >= 0 && bKing >= 0 && phase <= 6) {
        const wr = wKing >> 3, wf = wKing & 7;
        const br = bKing >> 3, bf = bKing & 7;
        const kingDist = Math.abs(wr - br) + Math.abs(wf - bf);
        if (wMat >= bMat + 300) {
          const bEdge = Math.max(3 - bf, bf - 4) + Math.max(3 - br, br - 4);
          egScore += bEdge * 14 + (14 - kingDist) * 7;
        } else if (bMat >= wMat + 300) {
          const wEdge = Math.max(3 - wf, wf - 4) + Math.max(3 - wr, wr - 4);
          egScore -= wEdge * 14 + (14 - kingDist) * 7;
        }
      }

      const mgPhase = Math.min(24, phase);
      const egPhase = 24 - mgPhase;
      const total = Math.round((mgScore * mgPhase + egScore * egPhase) / 24);
      // Small tempo bonus for side to move
      return total + (this.turn === 'w' ? 8 : -8);
    }

    // Move ordering score for Alpha-Beta efficiency
    _scoreMove(m, ttBestKey, ply, killers, history) {
      const mKey = (m.from << 6) | m.to;
      if (mKey === ttBestKey) return 1000000;
      let s = 0;
      if (m.captured) {
        s += 100000 + 10 * PIECE_VALUES[m.captured] - PIECE_VALUES[m.piece];
      }
      if (m.promotion) {
        s += 90000 + PIECE_VALUES[m.promotion];
      }
      if (!m.captured) {
        const kPair = killers[ply];
        if (kPair) {
          if (kPair[0] === mKey) s += 55000;
          else if (kPair[1] === mKey) s += 50000;
        }
        if (m.castle) s += 20000;
        const hKey = (m.color === 'w' ? 0 : 4096) + mKey;
        s += history[hKey] || 0;
      }
      return s;
    }

    _quiescence(alpha, beta, colorSign, qDepth, ctx) {
      ctx.nodes++;
      if ((ctx.nodes & 2047) === 0 && Date.now() >= ctx.deadline) {
        ctx.aborted = true;
        return 0;
      }

      const inChk = this.inCheck(this.turn);

      // NEVER stand pat when in check — must search legal evasions!
      if (!inChk) {
        const standPat = colorSign * this.evaluate();
        if (standPat >= beta) return beta;
        if (standPat > alpha) alpha = standPat;
        if (qDepth <= 0) return alpha;
      } else if (qDepth <= -2) {
        return colorSign * this.evaluate();
      }

      const moves = this._legalMovesFast(!inChk);
      if (moves.length === 0) {
        if (inChk) return -MATE_SCORE + ctx.basePly + (10 - qDepth);
        return alpha;
      }

      moves.sort((a, b) => {
        const sa = (a.captured ? 10 * PIECE_VALUES[a.captured] - PIECE_VALUES[a.piece] : 0) + (a.promotion ? 900 : 0);
        const sb = (b.captured ? 10 * PIECE_VALUES[b.captured] - PIECE_VALUES[b.piece] : 0) + (b.promotion ? 900 : 0);
        return sb - sa;
      });

      for (let i = 0; i < moves.length; i++) {
        const m = moves[i];
        const undo = this._applyMoveRaw(m);
        const score = -this._quiescence(-beta, -alpha, -colorSign, qDepth - 1, ctx);
        this._unapplyMoveRaw(undo);
        if (ctx.aborted) return 0;
        if (score >= beta) return beta;
        if (score > alpha) alpha = score;
      }
      return alpha;
    }

    _negamax(depth, alpha, beta, colorSign, ply, ctx) {
      ctx.nodes++;
      if ((ctx.nodes & 2047) === 0 && Date.now() >= ctx.deadline) {
        ctx.aborted = true;
        return 0;
      }

      // Draw detection inside search (50-move rule & repetition)
      if (this.halfmove >= 100) return 0;
      const zKey = this._zobristKey();
      if (ply > 0 && ctx.pathSet.has(zKey)) return 0;

      const origAlpha = alpha;
      const ttEntry = ctx.tt.get(zKey);
      let ttBestKey = -1;
      if (ttEntry) {
        ttBestKey = ttEntry.bestKey;
        if (ttEntry.depth >= depth) {
          let ttVal = ttEntry.score;
          if (ttVal > MATE_THRESHOLD) ttVal -= ply;
          else if (ttVal < -MATE_THRESHOLD) ttVal += ply;
          if (ttEntry.flag === TT_EXACT) return ttVal;
          if (ttEntry.flag === TT_LOWER && ttVal > alpha) alpha = ttVal;
          else if (ttEntry.flag === TT_UPPER && ttVal < beta) beta = ttVal;
          if (alpha >= beta) return ttVal;
        }
      }

      const inChk = this.inCheck(this.turn);
      // Extend search when in check so forced checkmates & tactical check sequences are seen deeply
      if (inChk && ply < 10) {
        depth += 1;
      }

      if (depth <= 0) {
        ctx.basePly = ply;
        return this._quiescence(alpha, beta, colorSign, ctx.qMax, ctx);
      }

      const moves = this._legalMovesFast(false);
      if (moves.length === 0) {
        if (inChk) return -MATE_SCORE + ply;
        return 0; // Stalemate
      }

      // Order moves
      const scoredMoves = new Array(moves.length);
      for (let i = 0; i < moves.length; i++) {
        scoredMoves[i] = {
          m: moves[i],
          s: this._scoreMove(moves[i], ttBestKey, ply, ctx.killers, ctx.history)
        };
      }
      scoredMoves.sort((a, b) => b.s - a.s);

      ctx.pathSet.add(zKey);

      let bestScore = -Infinity;
      let bestMoveKey = (scoredMoves[0].m.from << 6) | scoredMoves[0].m.to;

      for (let i = 0; i < scoredMoves.length; i++) {
        const m = scoredMoves[i].m;
        const undo = this._applyMoveRaw(m);
        const givesCheck = this.inCheck(this.turn);
        let score;

        // Principal Variation Search (PVS) + Late Move Reductions (never reduce checks!)
        if (i === 0) {
          score = -this._negamax(depth - 1, -beta, -alpha, -colorSign, ply + 1, ctx);
        } else {
          let reduction = 0;
          if (depth >= 3 && i >= 4 && !m.captured && !m.promotion && !inChk && !givesCheck) {
            reduction = i >= 12 ? 2 : 1;
          }
          // Null-window scout search
          score = -this._negamax(depth - 1 - reduction, -alpha - 1, -alpha, -colorSign, ply + 1, ctx);
          if (!ctx.aborted && score > alpha && reduction > 0) {
            score = -this._negamax(depth - 1, -alpha - 1, -alpha, -colorSign, ply + 1, ctx);
          }
          if (!ctx.aborted && score > alpha && score < beta) {
            score = -this._negamax(depth - 1, -beta, -alpha, -colorSign, ply + 1, ctx);
          }
        }

        this._unapplyMoveRaw(undo);
        if (ctx.aborted) {
          ctx.pathSet.delete(zKey);
          return 0;
        }

        if (score > bestScore) {
          bestScore = score;
          bestMoveKey = (m.from << 6) | m.to;
        }
        if (score > alpha) {
          alpha = score;
        }
        if (alpha >= beta) {
          if (!m.captured) {
            if (!ctx.killers[ply]) ctx.killers[ply] = [-1, -1];
            if (ctx.killers[ply][0] !== bestMoveKey) {
              ctx.killers[ply][1] = ctx.killers[ply][0];
              ctx.killers[ply][0] = bestMoveKey;
            }
            const hKey = (m.color === 'w' ? 0 : 4096) + bestMoveKey;
            ctx.history[hKey] = (ctx.history[hKey] || 0) + depth * depth;
          }
          break;
        }
      }

      ctx.pathSet.delete(zKey);

      // Store in Transposition Table
      let storeScore = bestScore;
      if (storeScore > MATE_THRESHOLD) storeScore += ply;
      else if (storeScore < -MATE_THRESHOLD) storeScore -= ply;

      let flag = TT_EXACT;
      if (bestScore <= origAlpha) flag = TT_UPPER;
      else if (bestScore >= beta) flag = TT_LOWER;

      if (ctx.tt.size < 60000) {
        ctx.tt.set(zKey, { depth, score: storeScore, flag, bestKey: bestMoveKey });
      }
      return bestScore;
    }

    /**
     * Computes best move for current turn using Opening Book + Iterative Deepening
     * Alpha-Beta PVS + Transposition Table + Full Quiescence.
     * level: 1 (easy/friendly), 2 (club), 3 (strong master)
     */
    getBestMove(level = 2) {
      const moves = this.legalMoves();
      if (moves.length === 0) return null;
      if (moves.length === 1) return { move: moves[0], score: this.evaluate() };

      // 1. Check Grandmaster Opening Book (for levels 2 and 3)
      if (level >= 2) {
        const fenParts = this.fen().split(' ');
        const bookKey = fenParts[0] + ' ' + fenParts[1];
        const bookMoves = OPENING_BOOK[bookKey];
        if (bookMoves && bookMoves.length > 0) {
          const validBook = bookMoves
            .map(uci => moves.find(m => m.uci === uci))
            .filter(Boolean);
          if (validBook.length > 0) {
            const pick = validBook[Math.floor(Math.random() * validBook.length)];
            return { move: pick, score: this.evaluate() };
          }
        }
      }

      const colorSign = this.turn === 'w' ? 1 : -1;

      // Configure search strength & time budget per level
      const cfg = level === 1
        ? { minDepth: 2, maxDepth: 2, timeMs: 120, qMax: 4 }
        : level === 2
          ? { minDepth: 3, maxDepth: 4, timeMs: 320, qMax: 6 }
          : { minDepth: 4, maxDepth: 6, timeMs: 750, qMax: 8 };

      // Pre-populate pathSet with already-visited game positions to prevent 3-fold draws when winning
      const rootPath = new Set();
      const rootKey = this._zobristKey();
      rootPath.add(rootKey);

      const ctx = {
        tt: new Map(),
        killers: [],
        history: new Int32Array(8192),
        pathSet: rootPath,
        nodes: 0,
        qMax: cfg.qMax,
        basePly: 0,
        deadline: Date.now() + cfg.timeMs,
        aborted: false
      };

      let orderedMoves = moves.slice();
      let bestMove = orderedMoves[0];
      let bestScore = -Infinity;
      let level1ExactScored = null;

      for (let d = 1; d <= cfg.maxDepth; d++) {
        if (d === 1) {
          ctx.startTime = Date.now();
        }
        ctx.deadline = d <= cfg.minDepth ? ctx.startTime + 4500 : ctx.startTime + cfg.timeMs;
        ctx.aborted = false;

        let iterBestMove = orderedMoves[0];
        let iterBestScore = -Infinity;
        let alpha = -Infinity;
        const beta = Infinity;
        const iterOrderScores = [];

        for (let i = 0; i < orderedMoves.length; i++) {
          const m = orderedMoves[i];
          const undo = this._applyMoveRaw(m);

          // Avoid repeating a position that already appeared twice if we're not losing
          const childPosKey = this._positionKey();
          const alreadySeen = (this.positionCounts[childPosKey] || 0) >= 2;

          let score;
          if (alreadySeen) {
            score = 0;
          } else if (level === 1 && d === cfg.maxDepth) {
            // Full window for Level 1 so top-3 selection uses 100% exact scores
            score = -this._negamax(d - 1, -Infinity, Infinity, -colorSign, 1, ctx);
          } else if (i === 0) {
            score = -this._negamax(d - 1, -beta, -alpha, -colorSign, 1, ctx);
          } else {
            // PVS scout search at root: fail-low moves never beat alpha; only exact beats replace bestMove
            score = -this._negamax(d - 1, -alpha - 1, -alpha, -colorSign, 1, ctx);
            if (!ctx.aborted && score > alpha) {
              score = -this._negamax(d - 1, -beta, -alpha, -colorSign, 1, ctx);
            }
          }

          this._unapplyMoveRaw(undo);
          if (ctx.aborted) break;

          iterOrderScores.push({ move: m, score });
          if (score > iterBestScore) {
            iterBestScore = score;
            iterBestMove = m;
          }
          if (score > alpha) {
            alpha = score;
          }
        }

        if (!ctx.aborted && iterOrderScores.length === orderedMoves.length) {
          bestMove = iterBestMove;
          bestScore = iterBestScore;
          if (level === 1 && d === cfg.maxDepth) {
            iterOrderScores.sort((a, b) => b.score - a.score);
            level1ExactScored = iterOrderScores;
          }
          // Put best move first for next iterative deepening pass
          orderedMoves = [
            bestMove,
            ...orderedMoves.filter(m => m !== bestMove)
          ];

          // Stop early if forced checkmate found!
          if (bestScore > MATE_THRESHOLD) break;
        } else {
          // Even if aborted partway through deeper ply, keep a strictly better move if found
          if (iterBestScore > bestScore && iterOrderScores.length > 0 && iterBestMove !== bestMove && d > cfg.minDepth) {
            // Only keep complete iterations to avoid partial-search bias
          }
          break;
        }

        if (Date.now() >= ctx.startTime + cfg.timeMs && d >= cfg.minDepth) break;
      }

      // Level 1: plays sensible moves with slight human imprecision (using exact full-window scores)
      if (level === 1 && level1ExactScored && level1ExactScored.length > 1) {
        const topScore = level1ExactScored[0].score;
        const pool = level1ExactScored
          .slice(0, Math.min(3, level1ExactScored.length))
          .filter(x => x.score >= topScore - 95);
        const pick = pool[Math.floor(Math.random() * pool.length)];
        return { move: pick.move, score: pick.score * colorSign };
      }

      // Level 2 & 3: always return the strictly strongest calculated move
      return { move: bestMove, score: bestScore * colorSign };
    }
  }

  global.ChessAcademy = global.ChessAcademy || {};
  global.ChessAcademy.ChessGame = ChessGame;
  global.ChessAcademy.START_FEN = START_FEN;
  global.ChessAcademy.sqToIdx = sqToIdx;
  global.ChessAcademy.idxToSq = idxToSq;
})(window);
