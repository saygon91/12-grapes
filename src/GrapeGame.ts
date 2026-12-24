
/** Runs the whole round: chimes, falling grapes, mouth catching, cheeks, burst and result. */
@component()
export class GrapeGame extends APJS.BasicScriptComponent {
  @slider(0.8, 1.8, 0.05)
  @tooltip("Seconds between chimes. Lower is harder.")
  @serializeProperty beatSec: number = 1.15;
  @slider(0.2, 1, 0.05)
  @tooltip("Cheek size after twelve grapes.")
  @serializeProperty cheekMax: number = 1;
  @slider(0, 1, 0.05)
  @tooltip("How far to the sides grapes fall. 0 drops them all in the middle.")
  @serializeProperty spread: number = 1;
  @header("Advanced — Scene Wiring")
  @serializeProperty clock: APJS.SceneObject;
  @serializeProperty hourHand: APJS.SceneObject;
  @serializeProperty minuteHand: APJS.SceneObject;
  @serializeProperty grapes: APJS.SceneObject[] = [];
  @serializeProperty grapeLabels: APJS.SceneObject[] = [];
  @serializeProperty popup: APJS.SceneObject;
  @serializeProperty intro: APJS.SceneObject;
  @serializeProperty hint: APJS.SceneObject;
  @serializeProperty result: APJS.SceneObject;
  @serializeProperty heart: APJS.SceneObject;
  @serializeProperty letter: APJS.SceneObject;
  @serializeProperty nameLabel: APJS.SceneObject;
  @serializeProperty monthLine: APJS.SceneObject;
  @serializeProperty placeLine: APJS.SceneObject;
  @serializeProperty loves: APJS.SceneObject[] = [];
  @serializeProperty cells: APJS.SceneObject[] = [];
  @serializeProperty cellLabels: APJS.SceneObject[] = [];
  @serializeProperty retryButton: APJS.SceneObject;
  @serializeProperty cheekLeft: APJS.SceneObject;
  @serializeProperty cheekRight: APJS.SceneObject;
  @serializeProperty stretchLeft: APJS.SceneObject;
  @serializeProperty stretchRight: APJS.SceneObject;
  @serializeProperty shade: APJS.SceneObject;
  @serializeProperty goal: APJS.SceneObject;
  @serializeProperty calendar: APJS.SceneObject;
  @serializeProperty bell: APJS.SceneObject;
  @serializeProperty gulp: APJS.SceneObject;
  @serializeProperty splat: APJS.SceneObject;
  @serializeProperty fireworks: APJS.SceneObject;
  @serializeProperty tick: APJS.SceneObject;
  private readonly MONTHS = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
  private readonly GREEN = new APJS.Color(0.72, 1, 0.42, 1);
  private readonly PINK = new APJS.Color(1, 0.72, 0.82, 1);
  private readonly RED = new APJS.Color(1, 0.42, 0.36, 1);
  private readonly WHITE = new APJS.Color(1, 1, 1, 1);
  private readonly LETTERS = ["A","B","D","E","G","K","L","M","N","O","R","S","T","V","Y","Z"];
  private meetIn: string[] = [];
  private places: string[] = [];
  private pick = -1; private spinStep = 0; private nextTick = 0; private lastPlace = -1; private love = 0;
  private state = -1; // 0 intro, 1 play, 2 burst, 3 result, 4 roulette
  private t = 0;
  private beat = 0;
  private resolved = 0;
  private caught: boolean[] = [];
  private flying: { on: boolean; month: number; t: number; x: number; lane: number; y: number; vx: number; vy: number; mode: number; mt: number; fall: number; side: number }[] = [];
  private mx = 0; private my = -100; private face = 400; private open = false; private lost = 9;
  private openFor = 0; private wasClosed = false;
  // Index 0 is the screen-left cheek, 1 the screen-right one: size, speed, target, visibility on a turned head.
  private cheek = [0, 0]; private cheekV = [0, 0]; private cheekT = [0, 0]; private seen = [1, 1];
  private swing = 9; private popT = 9; private spat = 0; private cellT: number[] = [];
  private lastLane = 0;
  private liq: APJS.FaceLiquify[] = [];
  private stretch: APJS.FaceStretchComponent[] = [];
  private mask: APJS.FaceMakeup;

  private st(o: APJS.SceneObject): APJS.ScreenTransform { return o.getComponent("ScreenTransform") as APJS.ScreenTransform; }
  private txt(o: APJS.SceneObject): APJS.Text { return o.getComponent("Text") as APJS.Text; }
  private img(o: APJS.SceneObject): APJS.Image { return o.getComponent("Image") as APJS.Image; }
  private put(o: APJS.SceneObject, x: number, y: number): void { this.st(o).anchoredPosition = new APJS.Vector2f(x, y); }
  private size(o: APJS.SceneObject, k: number): void { this.st(o).scale = new APJS.Vector2f(k, k); }
  private play(o: APJS.SceneObject): void { const a = o.getComponent("AudioComponent") as APJS.AudioComponent; a.stop(); a.play(); }

  private onRecordStart = (_e: APJS.IEvent) => { this.startRound(); };
  private onTouch = (e: APJS.IEvent) => {
    const d = e.args[0] as APJS.TouchData;
    if (d.phase !== APJS.TouchPhase.Began || this.state !== 3 || this.t < 0.8) return;
    if (APJS.TouchUtils.isScreenPointOnImage(d.position, this.img(this.retryButton))) this.startRound();
  };

  onStart(): void {
    this.liq = [this.cheekLeft, this.cheekRight].map(o => o.getComponent("FaceLiquify") as APJS.FaceLiquify);
    this.stretch = [this.stretchLeft, this.stretchRight].map(o => o.getComponent("FaceStretchComponent") as APJS.FaceStretchComponent);
    this.mask = this.shade.getComponent("FaceMakeup") as APJS.FaceMakeup;
    for (let i = 0; i < this.grapes.length; i++) this.flying.push({ on: false, month: 0, t: 0, x: 0, lane: 0, y: 0, vx: 0, vy: 0, mode: 0, mt: 0, fall: 1.5, side: 0 });
    this.meetIn = [
      APJS.I18n.tr("YOU WILL MEET IN JANUARY"), APJS.I18n.tr("YOU WILL MEET IN FEBRUARY"), APJS.I18n.tr("YOU WILL MEET IN MARCH"),
      APJS.I18n.tr("YOU WILL MEET IN APRIL"), APJS.I18n.tr("YOU WILL MEET IN MAY"), APJS.I18n.tr("YOU WILL MEET IN JUNE"),
      APJS.I18n.tr("YOU WILL MEET IN JULY"), APJS.I18n.tr("YOU WILL MEET IN AUGUST"), APJS.I18n.tr("YOU WILL MEET IN SEPTEMBER"),
      APJS.I18n.tr("YOU WILL MEET IN OCTOBER"), APJS.I18n.tr("YOU WILL MEET IN NOVEMBER"), APJS.I18n.tr("YOU WILL MEET IN DECEMBER")];
    this.places = [
      APJS.I18n.tr("AT A WEDDING"), APJS.I18n.tr("AT THE GYM"), APJS.I18n.tr("IN A TAXI"), APJS.I18n.tr("AT WORK"),
      APJS.I18n.tr("ON A TRIP"), APJS.I18n.tr("AT A PARTY"), APJS.I18n.tr("IN THE ELEVATOR"), APJS.I18n.tr("IN THE COMMENTS"),
      APJS.I18n.tr("AT THE SUPERMARKET"), APJS.I18n.tr("THROUGH YOUR BEST FRIEND"), APJS.I18n.tr("YOU ALREADY KNOW THEM"), APJS.I18n.tr("OH NO, IT IS YOUR EX")];
    this.clearRound();
    this.state = 0;
    this.intro.setEnabledInHierarchy(true);
    this.clock.setEnabledInHierarchy(false);
    const g = APJS.EventManager.getGlobalEmitter();
    g.on(APJS.EventType.RecordStart, this.onRecordStart);
    g.on(APJS.EventType.Touch, this.onTouch);
  }
  onDestroy(): void {
    const g = APJS.EventManager.getGlobalEmitter();
    g.off(APJS.EventType.RecordStart, this.onRecordStart);
    g.off(APJS.EventType.Touch, this.onTouch);
  }

  private clearRound(): void {
    this.love = 0; this.pick = -1;
    this.t = 0; this.beat = 0; this.resolved = 0; this.caught = []; this.spat = 0;
    this.cheek = [0, 0]; this.cheekV = [0, 0]; this.cheekT = [0, 0]; this.swing = 9; this.popT = 9;
    this.cellT = this.MONTHS.map(() => -1);
    this.flying.forEach((f, i) => { f.on = false; this.grapes[i].setEnabledInHierarchy(false); });
    this.popup.setEnabledInHierarchy(false);
    this.result.setEnabledInHierarchy(false);
    this.setHands(0);
    this.applyCheeks(0);
    this.calendar.setEnabledInHierarchy(false);
    this.MONTHS.forEach((_m, i) => {
      const p = this.cellPos(i);
      this.put(this.cells[i], p.x, p.y); this.size(this.cells[i], 1); this.st(this.cells[i]).rotation = 0;
      this.cells[i].setEnabledInHierarchy(true);
      this.paintCell(i, 0);
    });
  }
  /** 0 waiting, 1 caught and held in the cheeks, 2 missed, 3 filled in the calendar. */
  private paintCell(i: number, look: number): void {
    const im = this.img(this.cells[i]);
    im.color = look === 2 ? new APJS.Color(0.25, 0.2, 0.25, 1) : this.WHITE;
    im.opacity = look === 3 ? 1 : look === 2 ? 0.85 : look === 1 ? 0.75 : 0.35;
    this.txt(this.cellLabels[i]).color = look === 2 ? this.RED : look === 1 ? this.GREEN : this.WHITE;
  }
  private startRound(): void {
    this.clearRound();
    this.state = 1;
    this.intro.setEnabledInHierarchy(false);
    this.clock.setEnabledInHierarchy(true);
    this.calendar.setEnabledInHierarchy(true);
    this.goal.setEnabledInHierarchy(true);
  }
  private setHands(n: number): void {
    this.st(this.minuteHand).rotation = 72 - n * 6;
    this.st(this.hourHand).rotation = 6 - n * 0.5;
  }
  private applyCheeks(shake: number): void {
    for (let i = 0; i < 2; i++) {
      const full = Math.max(-0.25, this.cheek[i] + (this.cheekT[i] > 0 ? shake : 0));
      const v = full * this.seen[i];
      this.liq[i].intensityX = 0.7 * Math.max(-0.3, Math.min(1.15, v));
      this.liq[i].intensityY = this.liq[i].intensityX;
      this.stretch[i].intensity = Math.max(0, Math.min(100, full * 100));
    }
    this.mask.intensity = Math.max(0, Math.min(1, Math.max((this.cheek[0] + this.cheek[1]) * 0.42, this.love * 0.75)));
  }

  private readFace(dt: number): void {
    const r = APJS.AlgorithmManager.getResult();
    this.lost += dt;
    if (r.getFaceCount() > 0) {
      const f = r.getFaceBaseInfo(0);
      const p = f.pointsArray;
      const X = (i: number) => (p[i * 2] - 0.5) * 720;
      const Y = (i: number) => (p[i * 2 + 1] - 0.5) * 1280;
      const cx = (X(98) + X(102)) / 2, cy = (Y(98) + Y(102)) / 2;
      const eye = Math.max(40, Math.sqrt((X(104) - X(105)) ** 2 + (Y(104) - Y(105)) ** 2));
      const k = this.lost > 0.3 ? 1 : 1 - Math.exp(-dt / 0.05);
      this.mx += (cx - this.mx) * k; this.my += (cy - this.my) * k; this.face = eye;
      this.open = Math.abs(Y(98) - Y(102)) / eye > 0.22 || f.hasAction(APJS.FaceAction.MouthAh);
      this.lost = 0;
      const nose = X(46), a = Math.abs(nose - Math.min(X(4), X(28))), b = Math.abs(Math.max(X(4), X(28)) - nose);
      const share = a / Math.max(1, a + b);
      this.seen[0] = Math.max(0, Math.min(1, (share - 0.12) / 0.16));
      this.seen[1] = Math.max(0, Math.min(1, (1 - share - 0.12) / 0.16));
    } else if (this.lost > 0.3) this.open = false;
  }

  private spawn(): void {
    const i = this.flying.findIndex(f => !f.on);
    if (i < 0) { this.resolve(this.beat, false); return; }
    let lane = 0;
    for (let k = 0; k < 8; k++) { lane = (Math.random() * 2 - 1) * 200; if (Math.abs(lane - this.lastLane) > 90) break; }
    this.lastLane = lane;
    const f = this.flying[i];
    f.on = true; f.month = this.beat; f.t = 0; f.x = 0; f.y = 420; f.lane = lane * this.spread; f.mode = 0; f.mt = 0;
    f.fall = 1.5 - 0.45 * (this.beat / 11);
    this.txt(this.grapeLabels[i]).text = this.MONTHS[this.beat];
    this.grapes[i].setEnabledInHierarchy(true);
    this.st(this.grapes[i]).rotation = 0;
    this.img(this.grapes[i]).opacity = 1;
  }
  private resolve(month: number, ok: boolean): void {
    this.caught[month] = ok; this.resolved++;
    const t = this.txt(this.popup);
    t.text = ok ? APJS.I18n.tr("+1 LOVE CHANCE") : APJS.I18n.tr("NO LOVE IN {0}", this.MONTHS[month]);
    this.paintCell(month, ok ? 1 : 2);
    t.color = ok ? this.GREEN : this.RED;
    this.popup.setEnabledInHierarchy(true); this.popT = 0;
    this.play(ok ? this.gulp : this.splat);
    if (ok) this.aimCheeks(this.count());
  }
  /** Grapes go left, right, left... so each catch pops one cheek. */
  private aimCheeks(n: number): void {
    const held = [Math.ceil(n / 2), Math.floor(n / 2)];
    for (let i = 0; i < 2; i++) {
      const to = held[i] === 0 ? 0 : this.cheekMax * (0.28 + 0.72 * held[i] / 6);
      if (to > this.cheekT[i]) this.cheekV[i] += 5;
      this.cheekT[i] = to;
    }
  }
  private count(): number { let n = 0; for (let i = 0; i < 12; i++) if (this.caught[i]) n++; return n; }

  private moveGrapes(dt: number): void {
    const R = Math.max(62, Math.min(120, this.face * 0.62));
    this.flying.forEach((f, i) => {
      if (!f.on) return;
      f.t += dt; f.mt += dt;
      const o = this.grapes[i];
      let scale = Math.min(1, 0.35 + f.t * 3);
      if (f.mode === 0) {
        const u = f.t / f.fall;
        const s = Math.min(1, u * 1.8);
        f.x = f.lane * s * (2 - s);
        f.y = 420 - 520 * (0.55 * u + 0.45 * u * u);
        this.st(o).rotation = Math.sin(f.t * 6) * 8;
        const dx = f.x - this.mx, dy = f.y - this.my;
        const near = Math.abs(dx) < R;
        if (this.lost < 0.3 && this.open && near && Math.abs(dy) < R * 0.9) { f.mode = 1; f.mt = 0; f.side = this.count() % 2; this.resolve(f.month, true); this.txt(this.grapeLabels[i]).text = ""; }
        else if (this.lost < 0.3 && near && dy < R * 0.35 && dy > -R * 0.6) { f.mode = 2; f.mt = 0; f.vx = (dx >= 0 ? 1 : -1) * 330; f.vy = 420; this.resolve(f.month, false); }
        else if (f.y < Math.min(this.my - R * 1.6, -230)) { f.mode = 2; f.mt = 0; f.vx = 0; f.vy = -560; this.resolve(f.month, false); }
      } else if (f.mode === 1) {
        // Into the mouth first, then a fading grape slides behind the cheek it fills.
        const inCheek = f.mt > 0.13;
        const tx = this.mx + (inCheek ? (f.side === 0 ? -1 : 1) * this.face * 1.05 : 0);
        const ty = this.my + (inCheek ? this.face * 0.18 : 0);
        const k = 1 - Math.exp(-dt / (inCheek ? 0.07 : 0.035));
        f.x += (tx - f.x) * k; f.y += (ty - f.y) * k;
        scale = inCheek ? 0.6 : 1 - 0.4 * f.mt / 0.13;
        this.img(o).opacity = inCheek ? Math.max(0, 0.75 * (1 - (f.mt - 0.13) / 0.32)) : 1;
        if (f.mt > 0.45) { f.on = false; o.setEnabledInHierarchy(false); }
      } else {
        f.vy -= 1700 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
        this.st(o).rotation += dt * (f.vx > 0 ? -420 : 420);
        if (f.y < -760) { f.on = false; o.setEnabledInHierarchy(false); }
      }
      this.put(o, f.x, f.y); this.size(o, scale);
    });
  }

  private show(on: boolean, ...list: APJS.SceneObject[]): void { list.forEach(o => o.setEnabledInHierarchy(on)); }

  private showResult(): void {
    this.show(true, this.result);
    this.show(false, this.heart, this.nameLabel, this.monthLine, this.placeLine, this.retryButton, this.clock, this.popup, this.goal, ...this.loves, ...this.grapes);
    this.flying.forEach(f => { f.on = false; });
    this.state = 2; this.t = 0; this.spat = 0;
  }

  /** The roulette hops over the caught months only: every grape is one more chance. */
  private startSpin(): void {
    this.state = 4; this.t = 0; this.spinStep = 0; this.nextTick = 0.25; this.pick = -1;
    this.show(true, this.heart, this.nameLabel);
    this.txt(this.letter).text = "?";
    if (this.count() === 0) this.reveal();
  }
  private runSpin(): void {
    this.size(this.heart, Math.min(1, this.t * 6) * (1 + 0.06 * Math.sin(this.t * 18)));
    if (this.t < this.nextTick) return;
    if (this.spinStep >= 15) { this.reveal(); return; }
    const pool = this.MONTHS.map((_m, i) => i).filter(i => this.caught[i]);
    let next = pool[Math.floor(Math.random() * pool.length)];
    if (next === this.pick && pool.length > 1) next = pool[(pool.indexOf(next) + 1) % pool.length];
    this.focus(next);
    this.txt(this.letter).text = this.LETTERS[Math.floor(Math.random() * this.LETTERS.length)];
    this.play(this.tick);
    this.spinStep++;
    this.nextTick = this.t + (this.spinStep >= 15 ? 0.5 : 0.07 + 0.2 * Math.pow(this.spinStep / 15, 2.5));
  }
  private focus(month: number): void {
    this.pick = month;
    for (let i = 0; i < 12; i++) {
      if (!this.caught[i]) continue;
      this.size(this.cells[i], i === month ? 1.35 : 0.9);
      this.img(this.cells[i]).opacity = i === month ? 1 : 0.5;
      this.txt(this.cellLabels[i]).color = i === month ? this.PINK : this.WHITE;
    }
  }
  private reveal(): void {
    const won = this.pick >= 0;
    let p = Math.floor(Math.random() * this.places.length);
    if (p === this.lastPlace) p = (p + 1) % this.places.length;
    this.lastPlace = p;
    this.txt(this.monthLine).text = won ? this.meetIn[this.pick] : APJS.I18n.tr("NO GRAPES, NO LOVE");
    this.txt(this.placeLine).text = won ? this.places[p] : APJS.I18n.tr("EAT AT LEAST ONE!");
    this.show(true, this.monthLine, this.placeLine, this.retryButton);
    if (won) { this.show(true, ...this.loves); this.play(this.fireworks); this.play(this.bell); } else this.play(this.splat);
    this.state = 3; this.t = 0;
  }
  private runResult(dt: number): void {
    this.size(this.heart, 1 + 0.35 * Math.exp(-this.t * 5) + 0.04 * Math.sin(this.t * 7));
    this.size(this.monthLine, Math.min(1, 0.3 + this.t * 5));
    this.size(this.placeLine, Math.max(0.01, Math.min(1, (this.t - 0.35) * 5)));
    if (this.pick < 0) return;
    this.love = Math.min(1, this.love + dt * 1.5);
    this.loves.forEach((o, i) => {
      const u = (this.t * 0.34 + i / 6) % 1;
      const side = i % 2 === 0 ? -1 : 1;
      this.put(o, side * (215 + 28 * (i % 3) + 16 * Math.sin(this.t * 2.4 + i)), -60 + 620 * u);
      this.img(o).opacity = Math.min(1, this.t * 3) * Math.min(1, u * 6) * Math.min(1, (1 - u) * 3);
      this.st(o).rotation = 12 * Math.sin(this.t * 2 + i * 1.7);
      this.size(o, 0.7 + 0.15 * (i % 3));
    });
  }
  private cellPos(i: number): APJS.Vector2f { return new APJS.Vector2f(-200 + 80 * (i % 6), i < 6 ? -184 : -262); }

  private runBurst(dt: number): void {
    const n = this.count();
    let order = 0;
    let done = true;
    for (let i = 0; i < 12; i++) {
      if (!this.caught[i]) continue;
      const at = 0.1 + order * 0.09; order++;
      if (this.cellT[i] < 0) {
        if (this.t < at) { done = false; continue; }
        this.cellT[i] = 0; this.paintCell(i, 3); this.spat++;
        this.aimCheeks(n - this.spat);
      }
      this.cellT[i] += dt;
      const u = Math.min(1, this.cellT[i] / 0.38);
      if (u < 1) done = false;
      const e = 1 - (1 - u) * (1 - u);
      const c = this.cellPos(i);
      this.put(this.cells[i], this.mx + (c.x - this.mx) * e, this.my + (c.y - this.my) * e + Math.sin(Math.PI * u) * 170);
      this.st(this.cells[i]).rotation = 360 * (1 - e);
      this.size(this.cells[i], 0.4 + 0.6 * u);
    }
    if (done && this.t > 0.5) this.startSpin();
  }

  onUpdate(dt: number): void {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    this.readFace(dt);
    let shake = 0;
    if (this.state === 0) {
      this.size(this.hint, 1 + 0.05 * Math.sin(this.t * 6));
      if (!this.open && this.lost < 0.3) this.wasClosed = true;
      this.openFor = this.open && this.wasClosed ? this.openFor + dt : 0;
      if (this.openFor > 0.12) { this.openFor = 0; this.wasClosed = false; this.startRound(); }
    } else if (this.state === 1) {
      while (this.beat < 12 && this.t >= 0.35 + this.beat * this.beatSec) {
        this.play(this.bell); this.swing = 0; this.spawn(); this.beat++; this.setHands(this.beat);
      }
      this.moveGrapes(dt);
      if (this.resolved >= 12) {
        if (this.spat === 0) { this.spat = 1; this.t = 0; }
        shake = Math.min(1, this.t / 0.8);
        if (this.t > 0.9) this.showResult();
      }
    } else if (this.state === 2) this.runBurst(dt);
    else if (this.state === 4) this.runSpin();
    else if (this.state === 3) this.runResult(dt);
    this.swing += dt;
    const a = Math.exp(-this.swing * 4);
    this.st(this.clock).rotation = Math.sin(this.swing * 22) * 9 * a;
    this.size(this.clock, 1 + 0.14 * a);
    this.popT += dt;
    if (this.popT < 0.7) {
      this.put(this.popup, Math.max(-80, Math.min(80, this.mx)), Math.max(-106, this.my - this.face * 1.2));
      this.size(this.popup, 1 + 0.35 * Math.exp(-this.popT * 12));
    } else this.popup.setEnabledInHierarchy(false);
    for (let i = 0; i < 2; i++) {
      this.cheekV[i] += ((this.cheekT[i] - this.cheek[i]) * 260 - this.cheekV[i] * 15) * dt;
      this.cheek[i] += this.cheekV[i] * dt;
    }
    if (this.state === 1 && this.t > 2.4 && this.resolved < 12) this.goal.setEnabledInHierarchy(false);
    this.applyCheeks(shake * 0.12 * Math.sin(this.t * 55));
  }
}
