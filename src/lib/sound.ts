let ctxRef: AudioContext | null = null;

/** How loud the effects are, as the master bus's gain: every sound of the site leaves through it. 0.7 since the owner's
 *  "SFX a bit too loud" (2026-11-24); it stood at 1. */
export const SFX_LEVEL = 0.7;

/** Whether a context wants a resume(): any state but `running` and `closed`. Safari has one the standard lacks,
 *  `interrupted` (after a call, Siri, an alarm), and asking only for `suspended` could leave the effects silent though
 *  SFX read ON (the review's scan, 2026-12-23). */
const asleep = (ctx: AudioContext): boolean => ctx.state !== 'running' && ctx.state !== 'closed';

/** Whether a navigation (the Navigation API's navigate event) takes this page away: to another document over http(s),
 *  and not as a download. A history entry of the page's own (THE LIST's), a mail link and a download leave it standing. */
function leavesPage(e: Event): boolean {
  const { destination, downloadRequest } = e as Event & {
    destination?: { url?: string; sameDocument?: boolean };
    downloadRequest?: string | null;
  };
  if (!destination || destination.sameDocument || typeof downloadRequest === 'string') return false;
  try { return /^https?:$/.test(new URL(destination.url ?? '').protocol); } catch { return false; }
}

class SoundEngine {
  enabled = true;
  private master: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private unlockCbs: (() => void)[] = [];
  private armed = false;
  /** On touch devices the bus exits through this element (see ensureCtx), fed by this destination's stream. Both are
   *  null while the route is let go (releaseMedia) and until the next gesture builds it again (unlock). */
  private mediaEl: HTMLAudioElement | null = null;
  private mediaOut: MediaStreamAudioDestinationNode | null = null;
  private routeKind: 'direct' | 'media' = 'direct';

  constructor() {
    // v2 key: the pre-rewrite engine was near-inaudible, so a stored 'off'
    // from that era usually captured frustration, not intent. The new engine
    // starts from its own key — everyone defaults to sound ON once; anyone
    // who truly wants silence flips SFX again and v2 remembers it.
    try { this.enabled = localStorage.getItem('rvl-sound-v2') !== 'off'; } catch { /* private mode */ }
  }

  /** Called once by the shell. Optimistic: Chrome propagates user activation
   *  across same-origin navigations, so a page reached by clicking a link may
   *  start its AudioContext immediately — sound then flows page to page
   *  instead of re-locking on every load. Cold loads (no activation yet) arm
   *  gesture listeners; off a touch screen they skip context creation (no
   *  autoplay warning), on one they make it at idle (ensureCtxAtIdle: Chrome
   *  then logs "The AudioContext was not allowed to start", once). */
  init(): void {
    const activated = (navigator as Partial<{ userActivation: { hasBeenActive: boolean } }>)
      .userActivation?.hasBeenActive;
    if (activated !== false) this.ensureCtx();
    else if (navigator.maxTouchPoints > 0) this.ensureCtxAtIdle();
    this.arm(); // stays armed even when already running — recovery is free
    if (this.ready()) this.flushUnlockCbs();
  }

  /** On a touch screen the context is made once the page is loaded and idle, suspended, so the first touch only
   *  resumes it. Made inside that touch it was one long task (about 160 ms on a slowed phone profile) right as the
   *  finger lands, and the first touch on WORK's strip starts a drag (owner, 2026-11-25: "The performance when
   *  scrolling the Work section is super laggy"). A gesture before then still makes it there, as before. */
  private ensureCtxAtIdle(): void {
    const make = () => { if (!ctxRef) this.ensureCtx(); };
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    // (a second after the load, then at idle: clear of the boot's own work and of the strip's arrival; Safari has no idle callback)
    const later = () => window.setTimeout(() => { if (ric) ric(make, { timeout: 3000 }); else make(); }, 1000);
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later, { once: true });
  }

  /** For a page whose picture never stands still (ABOUT's film): the context made now, asleep, at a moment the page
   *  chooses. Made inside the first click it held the picture for 183 ms on a slowed machine; the click then only wakes
   *  it. Nothing with SFX off: the switch makes its own as it is pressed. */
  warm(): void { if (this.enabled) this.ensureCtx(); }

  /** Hears the visitor's hands from now on: init() does it as the shell mounts, which is after the loading screen, and a
   *  press during that was lost (found 2026-12-31: ABOUT stayed silent though the visitor had pressed). */
  listen(): void { this.arm(); }

  /** Any user gesture may call this; idempotent. */
  unlock(): void {
    const ctx = this.ensureCtx();
    if (ctx && asleep(ctx)) void ctx.resume().catch(() => { /* not a gesture */ });
    // a media route let go as the page left (armRelease) is built again here, inside the gesture, so that its new
    // element is played inside one too (wakeMedia, next): nothing builds it anywhere else
    if (ctx && this.routeKind === 'media' && !this.mediaEl) this.buildMedia(ctx);
    this.wakeMedia();
  }

  /** The media-route element needs its own gesture-blessed play(); idempotent. */
  private wakeMedia(): void {
    if (this.mediaEl && this.mediaEl.paused) {
      void this.mediaEl.play().catch(() => { /* next gesture retries */ });
    }
  }

  onUnlock(cb: () => void): void {
    if (this.ready()) cb();
    else this.unlockCbs.push(cb);
  }

  private ready(): boolean {
    return ctxRef !== null && ctxRef.state === 'running';
  }

  private flushUnlockCbs(): void {
    for (const cb of this.unlockCbs.splice(0)) cb();
  }

  /** Gesture listeners stay armed for the page's life: unlock() is idempotent
   *  and near-free once running, and a single swallowed attempt must never
   *  leave the whole site mute. Unlock callbacks flush via the context's own
   *  statechange listener (ensureCtx). */
  private arm(): void {
    if (this.armed) return;
    this.armed = true;
    const onGesture = () => this.unlock();
    window.addEventListener('pointerdown', onGesture);
    window.addEventListener('keydown', onGesture);
    window.addEventListener('touchend', onGesture);
  }

  private ensureCtx(): AudioContext | null {
    if (!ctxRef) {
      try { ctxRef = new AudioContext(); } catch { return null; }
      // one master bus: a single volume point, and an analyser tap so the
      // output is verifiable (window.rvlSound.level())
      this.master = ctxRef.createGain();
      this.master.gain.value = SFX_LEVEL;
      this.analyser = ctxRef.createAnalyser();
      this.analyser.fftSize = 256;
      this.master.connect(this.analyser);
      // The last hop decides whether phones ever hear anything: bare
      // ctx.destination is "sound effects" to iOS and the ringer switch mutes
      // it — which is where most phones live. A MediaStream-fed <audio>
      // element is MEDIA: it rides the volume buttons like a video would. So
      // touch devices exit through the element; everything else stays direct.
      if (navigator.maxTouchPoints > 0 && 'createMediaStreamDestination' in ctxRef) {
        this.routeKind = 'media';
        this.buildMedia(ctxRef);
        this.armRelease();
      } else {
        this.analyser.connect(ctxRef.destination);
      }
      ctxRef.addEventListener('statechange', () => {
        if (this.ready()) this.flushUnlockCbs();
      });
      // lifecycle hardening: a context can come back suspended (or interrupted)
      // from a hidden tab, and an output-device swap sometimes leaves it bound to a dead
      // stream — a suspend/resume cycle re-acquires the current default.
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && ctxRef && asleep(ctxRef)) {
          void ctxRef.resume().catch(() => { /* next gesture retries */ });
        }
        // backgrounding pauses the media-route element like any other media
        if (!document.hidden) this.wakeMedia();
      });
      navigator.mediaDevices?.addEventListener?.('devicechange', () => {
        if (ctxRef?.state !== 'running') return;
        void ctxRef.suspend().then(() => ctxRef?.resume()).catch(() => { /* keep whatever we have */ });
      });
    }
    return ctxRef;
  }

  /** The media route: a MediaStream destination fed by the master's tap, and the element that plays its stream. Only
   *  made here: wakeMedia plays the element, inside a gesture. */
  private buildMedia(ctx: AudioContext): void {
    if (!this.analyser) return;
    const mediaOut = ctx.createMediaStreamDestination();
    const el = document.createElement('audio');
    el.srcObject = mediaOut.stream;
    el.setAttribute('playsinline', '');
    (el as HTMLAudioElement & { playsInline: boolean }).playsInline = true;
    this.analyser.connect(mediaOut);
    this.mediaOut = mediaOut;
    this.mediaEl = el;
  }

  /** The media route's stream holds a live track, and a page with a live track is never kept in the browser's
   *  back/forward cache (Chrome: "LiveMediaStreamTrack"), so on a touch screen every Back loaded the page afresh. So
   *  the page lets the route go as it leaves, and the next gesture builds it again (unlock). Two moments, because a
   *  browser may weigh the page before its pagehide runs (Chrome decides as the next page commits): a navigation the
   *  page starts to another document (the Navigation API's navigate, where there is one), and every pagehide. A page
   *  that stays after all (a navigation that never lands) has its route back at the next touch. */
  private armRelease(): void {
    window.addEventListener('pagehide', () => this.releaseMedia());
    const navigation = (window as Window & { navigation?: EventTarget }).navigation;
    navigation?.addEventListener('navigate', (e) => { if (leavesPage(e)) this.releaseMedia(); });
  }

  /** Stops the route's track and lets its element go; the master and its tap stay as they are (rvlSound.level()). */
  private releaseMedia(): void {
    const out = this.mediaOut;
    const el = this.mediaEl;
    this.mediaOut = null;
    this.mediaEl = null;
    if (el) {
      el.pause();
      el.srcObject = null;
    }
    if (out) {
      for (const track of out.stream.getTracks()) track.stop();
      try { this.analyser?.disconnect(out); } catch { /* already apart */ }
    }
  }

  private ctx(): AudioContext | null {
    // never schedule into a suspended context: a queue of stale blips would
    // all fire at once on resume
    return this.ready() ? ctxRef : null;
  }

  private out(): AudioNode | null {
    return this.master;
  }

  private blip(freq: number, durS: number, type: OscillatorType, peak: number, q = 6): void {
    if (!this.enabled) return;
    const ctx = this.ctx();
    const out = this.out();
    if (!ctx || !out) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq;
    bp.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + durS);
    osc.connect(bp).connect(g).connect(out);
    osc.start(t);
    osc.stop(t + durS + 0.02);
  }

  hover(): void { this.blip(2400, 0.045, 'square', 0.14, 3); }

  click(): void {
    this.blip(300, 0.1, 'triangle', 0.32);
    // a sub-thump gives the tick physical weight on small speakers
    const ctx = this.ctx();
    const out = this.out();
    if (!this.enabled || !ctx || !out) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(70, t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.26, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  /** Channel change: a soft two-note chime — sine, slow attack, perfect
   *  fifth, lowpassed. The soothing counterpart to zap(). */
  chime(): void {
    if (!this.enabled) return;
    const ctx = this.ctx();
    const out = this.out();
    if (!ctx || !out) return;
    const t = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    lp.connect(out);
    const note = (freq: number, at: number, peak: number) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + at);
      g.gain.linearRampToValueAtTime(peak, t + at + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.5);
      osc.connect(g).connect(lp);
      osc.start(t + at);
      osc.stop(t + at + 0.55);
    };
    note(392, 0, 0.14); // G4
    note(587.33, 0.09, 0.12); // D5 — a gentle lift
  }

  /** The void answering a touch: one soft round droplet — a sine easing down
   *  a third, lowpassed, quiet. The gentle counterpart to zap(). */
  drop(): void {
    if (!this.enabled) return;
    const ctx = this.ctx();
    const out = this.out();
    if (!ctx || !out) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(392, t); // G4
    osc.frequency.exponentialRampToValueAtTime(311, t + 0.22); // eases to Eb4
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.045, t + 0.025); // soft attack — no click edge
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    osc.connect(lp).connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.46);
  }

  /** The datamosh tear: a falling shred of noise + a pitch-dropped square. */
  zap(): void {
    if (!this.enabled) return;
    const ctx = this.ctx();
    const out = this.out();
    if (!ctx || !out) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx, 0.2);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(3200, t);
    hp.frequency.exponentialRampToValueAtTime(280, t + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    src.connect(hp).connect(g).connect(out);
    src.start(t);
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(700, t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.15);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.12, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(og).connect(out);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  whoosh(): void {
    if (!this.enabled) return;
    const ctx = this.ctx();
    const out = this.out();
    if (!ctx || !out) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx, 0.45);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(300, t);
    lp.frequency.exponentialRampToValueAtTime(3200, t + 0.18);
    lp.frequency.exponentialRampToValueAtTime(150, t + 0.45);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.26, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    src.connect(lp).connect(g).connect(out);
    src.start(t);
  }

  // (the ambient room tone — a filtered noise hum — is gone: owner, "remove the ambient background sound")

  toggle(): boolean {
    this.enabled = !this.enabled;
    try { localStorage.setItem('rvl-sound-v2', this.enabled ? 'on' : 'off'); } catch { /* ok */ }
    return this.enabled;
  }

  /** Instantaneous output RMS from the master tap — 0 when silent. */
  level(): number {
    if (!this.analyser) return 0;
    const d = new Uint8Array(this.analyser.fftSize);
    this.analyser.getByteTimeDomainData(d);
    let sum = 0;
    for (const v of d) { const c = (v - 128) / 128; sum += c * c; }
    return Math.sqrt(sum / d.length);
  }

  /** The bus, for a page that synthesises its own ambience (the about
   *  page's city): the running context and the master gain to feed. `asleep`: also before it runs, for a page that lays its
   *  things out ahead (ABOUT's film); nothing is to be started in it then. */
  bus(asleep = false): { ctx: AudioContext; out: AudioNode } | null {
    return (asleep || this.ready()) && this.master && ctxRef ? { ctx: ctxRef, out: this.master } : null;
  }

  state(): string {
    return ctxRef ? ctxRef.state : 'none';
  }

  /** Which door the bus leaves through — 'media' on touch devices, plus
   *  whether that element is actually rolling ('released': let go as the page
   *  left, built again by the next gesture). */
  route(): string {
    if (this.routeKind === 'direct') return 'direct';
    if (!this.mediaEl) return 'media:released';
    return `media:${this.mediaEl.paused ? 'paused' : 'playing'}`;
  }

  private noiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
}

export const sound = new SoundEngine();

if (typeof window !== 'undefined') {
  // debug handle for verification, same pattern as rvlHero/rvlWorld/rvlReel
  (window as unknown as { rvlSound: unknown }).rvlSound = {
    state: () => sound.state(),
    level: () => sound.level(),
    test: () => sound.click(),
    route: () => sound.route(),
  };
}
