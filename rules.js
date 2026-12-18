// Minimal full-rules chess (castling, en passant, promotion, check, mate, draws).
// API mirrors the parts of chess.js the game uses.
const FILES = 'abcdefgh';
const idx = (sq) => (+sq[1] - 1) * 8 + FILES.indexOf(sq[0]);
const name = (i) => FILES[i & 7] + ((i >> 3) + 1);
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const KN = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const KG = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export class Chess {
  constructor(fen = START) { this.load(fen); }

  load(fen) {
    const [pos, turn, cast, ep, half, full] = fen.split(' ');
    this.b = new Array(64).fill(null);
    pos.split('/').forEach((row, i) => {
      let f = 0; const r = 7 - i;
      for (const ch of row) {
        if (/\d/.test(ch)) f += +ch;
        else { this.b[r * 8 + f] = { type: ch.toLowerCase(), color: ch === ch.toLowerCase() ? 'b' : 'w' }; f++; }
      }
    });
    this.t = turn; this.c = cast === '-' ? '' : cast;
    this.ep = ep === '-' ? -1 : idx(ep);
    this.half = +half || 0; this.full = +full || 1;
    this.hist = []; this.reps = { [this.key()]: 1 };
  }

  key() { return this.fen().split(' ').slice(0, 4).join(' '); }
  fen() {
    let s = '';
    for (let r = 7; r >= 0; r--) {
      let e = 0;
      for (let f = 0; f < 8; f++) {
        const p = this.b[r * 8 + f];
        if (!p) { e++; continue; }
        if (e) { s += e; e = 0; }
        s += p.color === 'w' ? p.type.toUpperCase() : p.type;
      }
      if (e) s += e;
      if (r) s += '/';
    }
    return `${s} ${this.t} ${this.c || '-'} ${this.ep < 0 ? '-' : name(this.ep)} ${this.half} ${this.full}`;
  }

  turn() { return this.t; }
  get(sq) { const p = this.b[idx(sq)]; return p ? { ...p } : null; }
  board() {
    const out = [];
    for (let r = 7; r >= 0; r--) {
      const row = [];
      for (let f = 0; f < 8; f++) { const p = this.b[r * 8 + f]; row.push(p ? { ...p, square: name(r * 8 + f) } : null); }
      out.push(row);
    }
    return out;
  }

  attacked(i, by) {
    const f0 = i & 7, r0 = i >> 3, b = this.b;
    const at = (f, r) => (f >= 0 && f < 8 && r >= 0 && r < 8 ? b[r * 8 + f] : undefined);
    const is = (p, types) => p && p.color === by && types.includes(p.type);
    const pd = by === 'w' ? -1 : 1;
    if (is(at(f0 - 1, r0 + pd), 'p') || is(at(f0 + 1, r0 + pd), 'p')) return true;
    for (const [df, dr] of KN) if (is(at(f0 + df, r0 + dr), 'n')) return true;
    for (const [df, dr] of KG) if (is(at(f0 + df, r0 + dr), 'k')) return true;
    for (const [dirs, types] of [[DIAG, 'bq'], [ORTH, 'rq']]) for (const [df, dr] of dirs) {
      for (let f = f0 + df, r = r0 + dr; ; f += df, r += dr) {
        const p = at(f, r);
        if (p === undefined) break;
        if (p) { if (is(p, types)) return true; break; }
      }
    }
    return false;
  }

  kingSq(color) { return this.b.findIndex((p) => p && p.type === 'k' && p.color === color); }
  inCheck() { return this.attacked(this.kingSq(this.t), this.t === 'w' ? 'b' : 'w'); }

  pseudo() {
    const out = [], b = this.b, me = this.t, them = me === 'w' ? 'b' : 'w';
    const add = (from, to, extra = {}) => {
      const cap = b[to];
      if (b[from].type === 'p' && (to >> 3 === 7 || to >> 3 === 0)) {
        for (const pr of 'qrbn') out.push({ from, to, captured: cap?.type, promotion: pr, ...extra });
      } else out.push({ from, to, captured: cap?.type, ...extra });
    };
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p || p.color !== me) continue;
      const f0 = i & 7, r0 = i >> 3;
      const ok = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
      if (p.type === 'p') {
        const d = me === 'w' ? 1 : -1, start = me === 'w' ? 1 : 6;
        if (ok(f0, r0 + d) && !b[i + 8 * d]) {
          add(i, i + 8 * d);
          if (r0 === start && !b[i + 16 * d]) add(i, i + 16 * d, { flag: 'double' });
        }
        for (const df of [-1, 1]) {
          if (!ok(f0 + df, r0 + d)) continue;
          const to = (r0 + d) * 8 + f0 + df;
          if (b[to] && b[to].color === them) add(i, to);
          else if (to === this.ep) out.push({ from: i, to, captured: 'p', flag: 'ep' });
        }
      } else if (p.type === 'n' || p.type === 'k') {
        for (const [df, dr] of p.type === 'n' ? KN : KG) {
          const f = f0 + df, r = r0 + dr;
          if (ok(f, r) && (!b[r * 8 + f] || b[r * 8 + f].color === them)) add(i, r * 8 + f);
        }
        if (p.type === 'k') {
          const home = me === 'w' ? 4 : 60, K = me === 'w' ? 'K' : 'k', Q = me === 'w' ? 'Q' : 'q';
          if (i === home && !this.attacked(i, them)) {
            if (this.c.includes(K) && !b[i + 1] && !b[i + 2] && !this.attacked(i + 1, them) && !this.attacked(i + 2, them))
              out.push({ from: i, to: i + 2, flag: 'k' });
            if (this.c.includes(Q) && !b[i - 1] && !b[i - 2] && !b[i - 3] && !this.attacked(i - 1, them) && !this.attacked(i - 2, them))
              out.push({ from: i, to: i - 2, flag: 'q' });
          }
        }
      } else {
        const dirs = p.type === 'b' ? DIAG : p.type === 'r' ? ORTH : [...DIAG, ...ORTH];
        for (const [df, dr] of dirs) for (let f = f0 + df, r = r0 + dr; ok(f, r); f += df, r += dr) {
          const t = b[r * 8 + f];
          if (!t) { add(i, r * 8 + f); continue; }
          if (t.color === them) add(i, r * 8 + f);
          break;
        }
      }
    }
    return out;
  }

  make(m) {
    const b = this.b, p = b[m.from], me = this.t;
    this.hist.push({ m, piece: p, cap: b[m.to], c: this.c, ep: this.ep, half: this.half, full: this.full, key: null });
    b[m.to] = m.promotion ? { type: m.promotion, color: me } : p;
    b[m.from] = null;
    if (m.flag === 'ep') b[m.to + (me === 'w' ? -8 : 8)] = null;
    if (m.flag === 'k') { b[m.from + 1] = b[m.from + 3]; b[m.from + 3] = null; }
    if (m.flag === 'q') { b[m.from - 1] = b[m.from - 4]; b[m.from - 4] = null; }
    this.ep = m.flag === 'double' ? (m.from + m.to) / 2 : -1;
    const strip = (sq, chars) => { if (m.from === sq || m.to === sq) for (const ch of chars) this.c = this.c.replace(ch, ''); };
    strip(4, 'KQ'); strip(60, 'kq'); strip(0, 'Q'); strip(7, 'K'); strip(56, 'q'); strip(63, 'k');
    this.half = p.type === 'p' || m.captured ? 0 : this.half + 1;
    if (me === 'b') this.full++;
    this.t = me === 'w' ? 'b' : 'w';
  }

  unmake() {
    const h = this.hist.pop(); if (!h) return null;
    const { m } = h, b = this.b, me = h.piece.color;
    b[m.from] = h.piece; b[m.to] = h.cap;
    if (m.flag === 'ep') b[m.to + (me === 'w' ? -8 : 8)] = { type: 'p', color: me === 'w' ? 'b' : 'w' };
    if (m.flag === 'k') { b[m.from + 3] = b[m.from + 1]; b[m.from + 1] = null; }
    if (m.flag === 'q') { b[m.from - 4] = b[m.from - 1]; b[m.from - 1] = null; }
    this.c = h.c; this.ep = h.ep; this.half = h.half; this.full = h.full; this.t = me;
    return h;
  }

  legalRaw() {
    const me = this.t, them = me === 'w' ? 'b' : 'w';
    return this.pseudo().filter((m) => { this.make(m); const ok = !this.attacked(this.kingSq(me), them); this.unmake(); return ok; });
  }

  san(m, all) {
    const p = this.b[m.from];
    let s;
    if (m.flag === 'k') s = 'O-O';
    else if (m.flag === 'q') s = 'O-O-O';
    else if (p.type === 'p') s = (m.captured ? FILES[m.from & 7] + 'x' : '') + name(m.to) + (m.promotion ? '=' + m.promotion.toUpperCase() : '');
    else {
      const twins = all.filter((o) => o.to === m.to && o.from !== m.from && this.b[o.from].type === p.type);
      let dis = '';
      if (twins.length) {
        if (!twins.some((o) => (o.from & 7) === (m.from & 7))) dis = FILES[m.from & 7];
        else if (!twins.some((o) => o.from >> 3 === m.from >> 3)) dis = String((m.from >> 3) + 1);
        else dis = name(m.from);
      }
      s = p.type.toUpperCase() + dis + (m.captured ? 'x' : '') + name(m.to);
    }
    this.make(m);
    if (this.inCheck()) s += this.legalRaw().length ? '+' : '#';
    this.unmake();
    return s;
  }

  verbose(m, all) {
    return { from: name(m.from), to: name(m.to), piece: this.b[m.from].type, color: this.t, captured: m.captured, promotion: m.promotion, san: this.san(m, all), raw: m };
  }

  moves({ square, verbose } = {}) {
    let all = this.legalRaw();
    const list = square ? all.filter((m) => m.from === idx(square)) : all;
    if (!verbose) return list.map((m) => this.san(m, all));
    return list.map((m) => this.verbose(m, all));
  }

  move(arg) {
    const all = this.legalRaw();
    let m;
    if (typeof arg === 'string') m = all.find((x) => this.san(x, all).replace(/[+#]/, '') === arg.replace(/[+#]/, ''));
    else if (arg.raw) m = arg.raw;
    else m = all.find((x) => x.from === idx(arg.from) && x.to === idx(arg.to) && (!x.promotion || x.promotion === (arg.promotion || 'q')));
    if (!m) throw new Error('Illegal move: ' + JSON.stringify(arg));
    const v = this.verbose(m, all);
    this.make(m);
    const k = this.key(); this.reps[k] = (this.reps[k] || 0) + 1;
    this.hist[this.hist.length - 1].key = k;
    return v;
  }

  undo() {
    const h = this.unmake();
    if (h && h.key) this.reps[h.key]--;
    return h;
  }

  // fast make/undo for search (no SAN, no repetition bookkeeping)
  searchMoves() { return this.legalRaw(); }
  push(m) { this.make(m); }
  pop() { this.unmake(); }

  isCheckmate() { return this.inCheck() && this.legalRaw().length === 0; }
  isStalemate() { return !this.inCheck() && this.legalRaw().length === 0; }
  isInsufficientMaterial() {
    const ps = this.b.filter((p) => p && p.type !== 'k');
    return ps.length === 0 || (ps.length === 1 && 'bn'.includes(ps[0].type));
  }
  isThreefoldRepetition() { return (this.reps[this.key()] || 0) >= 3; }
  isDraw() { return this.half >= 100 || this.isStalemate() || this.isInsufficientMaterial() || this.isThreefoldRepetition(); }
  isGameOver() { return this.isCheckmate() || this.isDraw(); }
}
