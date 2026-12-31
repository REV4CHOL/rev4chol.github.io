/** A PLACE'S STRIP: everything that belongs to one place of the film goes through it, and it goes where the picture has that place (sound-space.ts says where).
 *
 *      beds  (a cue takes them down) \              / under 120 Hz: straight to the middle, so that the weight is never lost
 *      cues --------------------------+-> together <
 *      near  (only close by) --------/              \ over it: the air -> how loud -> which way -> out
 *                                                                                    \-> the open space
 *  (What goes out into the space goes after the ears' node: its answer is louder from the side the thing stands on.)
 *
 *  WHICH WAY is worked out for two ears (a PannerNode, 'HRTF'): left and right, before and behind, over us. A machine the site calls weak, or one without
 *  that node, has left and right alone, and no space. Every number glides from where it is: nothing steps. */
import { PIECES, type Place } from './sound-space';

/** where the two halves part, Hz */
const PARTS = 120;
/** THE TWO EARS' NODE KEEPS A SOUND BACK a little while it works: the low half waits as long, or the two would take from each other where they meet, s.
 *  Measured in Chrome: without it 9 dB were missing round 100 Hz, just where his weight lies; with it the whole is within 3 dB from 30 to 500 Hz.
 *  Safari and Firefox have the node from the same source. */
const KEPT = 0.0076;
/** what is straight ahead comes out of that node about 2 dB lower between 500 and 4000 Hz than it went in: made up for */
const MADE_UP = 1.22;
/** a corner without a hump, dB; two of them in a row on either side add up to what went in */
const FLAT = -3.0103;

/** `to` from where it is; `fresh`: nothing is heard yet, so it stands there at once. */
export function glide(p: AudioParam, to: number, now: number, tau: number, fresh: boolean): void {
  if (fresh) { p.cancelScheduledValues(now); p.setValueAtTime(to, now); } else p.setTargetAtTime(to, now, tau);
}
/** One number of a node that glides; told again only when it is to be another. */
class Knob {
  constructor(private readonly param: AudioParam, private was: number, private readonly tau: number, private readonly least: number, private readonly share = 0.02) { param.value = was; }
  to(v: number, now: number, fresh: boolean): void {
    if (Math.abs(v - this.was) <= Math.max(this.least, this.share * Math.max(Math.abs(v), Math.abs(this.was))) && !(v === 0 && this.was !== 0)) return;
    this.was = v; glide(this.param, v, now, this.tau, fresh);
  }
}
/** whether this browser can say which way for two ears */
export const twoEars = (ctx: BaseAudioContext): boolean => { try { return typeof ctx.createPanner === 'function' && 'positionX' in ctx.createPanner(); } catch { return false; } };

/** A sound in one channel comes to this node in both. */
export function both(n: AudioNode): void { n.channelCount = 2; n.channelCountMode = 'explicit'; }

export class Strip {
  readonly beds: GainNode; readonly cues: GainNode; readonly near: GainNode;
  private readonly nodes: AudioNode[] = [];
  private readonly level: Knob; private readonly air: Knob; private readonly close: Knob; private readonly low: Knob | null = null; private readonly send: Knob | null = null;
  private readonly way: readonly Knob[];

  constructor(ctx: BaseAudioContext, to: AudioNode, space: AudioNode | null, plain: boolean) {
    const keep = <T extends AudioNode>(n: T): T => { this.nodes.push(n); return n; }, gain = (v: number): GainNode => { const g = keep(ctx.createGain()); g.gain.value = v; return g; };
    const filter = (type: BiquadFilterType, hz: number): BiquadFilterNode => { const f = keep(ctx.createBiquadFilter()); f.type = type; f.Q.value = FLAT; f.frequency.value = hz; return f; };
    this.beds = gain(1); this.cues = gain(1); this.near = gain(0);
    const all = gain(1), air = filter('lowpass', 18000), loud = gain(0);
    this.beds.connect(all); this.cues.connect(all); this.near.connect(all);
    this.level = new Knob(loud.gain, 0, 0.11, 1e-4); this.air = new Knob(air.frequency, 18000, 0.12, 5, 0.03); this.close = new Knob(this.near.gain, 0, 0.12, 1e-3);
    if (plain) {
      // (always two channels: that node plays one alone 3 dB lower in the middle, and the files are made for the same in both ears)
      const pan = keep(ctx.createStereoPanner()); both(pan);
      all.connect(air).connect(loud).connect(pan).connect(to);
      this.way = [new Knob(pan.pan, 0, 0.1, 0.01, 0)];
      return;
    }
    const under = gain(0), wait = keep(ctx.createDelay(0.05)), pan = keep(ctx.createPanner());
    // (one voice in the middle: what is under 120 Hz has no side)
    under.channelCount = 1; under.channelCountMode = 'explicit';
    wait.delayTime.value = KEPT;
    all.connect(filter('lowpass', PARTS)).connect(filter('lowpass', PARTS)).connect(under).connect(wait).connect(to);
    pan.panningModel = 'HRTF'; pan.distanceModel = 'linear'; pan.refDistance = 1; pan.maxDistance = 10000; pan.rolloffFactor = 0;
    all.connect(filter('highpass', PARTS)).connect(filter('highpass', PARTS)).connect(air).connect(loud).connect(pan).connect(to);
    this.low = new Knob(under.gain, 0, 0.11, 1e-4);
    if (space) { const out = gain(0); pan.connect(out).connect(space); this.send = new Knob(out.gain, 0, 0.2, 1e-4); }
    this.way = [new Knob(pan.positionX, 0, 0.09, 0.012, 0), new Knob(pan.positionY, 0, 0.09, 0.012, 0), new Knob(pan.positionZ, -1, 0.09, 0.012, 0)];
  }
  tell(p: Place, now: number, fresh = false): void {
    const plain = !this.low;
    this.level.to(plain ? p.level : p.level * MADE_UP, now, fresh); this.air.to(p.air, now, fresh); this.close.to(p.close, now, fresh); this.low?.to(p.low, now, fresh); this.send?.to(p.send, now, fresh);
    // (left and right alone: not quite to the side, or one ear had nothing of it)
    if (plain) { this.way[0].to(0.85 * p.x, now, fresh); return; }
    this.way[0].to(p.x, now, fresh); this.way[1].to(p.y, now, fresh); this.way[2].to(p.z, now, fresh);
  }
  free(): void { for (const n of this.nodes) n.disconnect(); this.nodes.length = 0; }
}

/** The open space round us: one for all of it, fed by what each strip sends. Silent until its own answer is made (sound-space.ts, makeSpace). IT IS HANDED
 *  OVER IN PIECES, each to a node of its own that begins where the one before ends: a browser works out what it needs for the whole of it at once, 29 ms in
 *  which no picture is painted; for a third of it, 9. */
export class Space {
  readonly in: GainNode;
  private readonly out: GainNode; private readonly parts: ConvolverNode[] = []; private readonly waits: DelayNode[] = [];
  constructor(private readonly ctx: BaseAudioContext, to: AudioNode) {
    this.in = ctx.createGain(); this.out = ctx.createGain();
    this.out.connect(to);
  }
  /** the `k`-th piece of the answer */
  open(answer: AudioBuffer, k: number): void {
    const { ctx } = this, long = Math.ceil(answer.length / PIECES), from = k * long, piece = ctx.createBuffer(2, Math.min(long, answer.length - from), answer.sampleRate), part = ctx.createConvolver();
    for (const c of [0, 1]) piece.copyToChannel(answer.getChannelData(c).subarray(from, from + piece.length), c);
    part.normalize = false; part.buffer = piece;
    if (k) { const wait = ctx.createDelay(from / answer.sampleRate + 0.1); wait.delayTime.value = from / answer.sampleRate; this.in.connect(wait).connect(part); this.waits.push(wait); } else this.in.connect(part);
    part.connect(this.out); this.parts.push(part);
  }
  free(): void { for (const n of [this.in, this.out, ...this.waits, ...this.parts]) n.disconnect(); for (const p of this.parts) p.buffer = null; this.parts.length = this.waits.length = 0; }
}
