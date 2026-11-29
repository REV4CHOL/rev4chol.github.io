/** THE FIGURE STUDIO. One rig at a time, photographed the way THE LIST draws its machines (src/works/list-machines.ts:
 *  the same parts shader, the same ink pass, the same 2:1 camera, one picture pixel a figure pixel), on a clear ground.
 *  `npm run figures` (scripts/make-figures.mjs) opens scripts/figures/bake.html in a headless browser, which shoots
 *  every clip of every figure here and hands the atlas back. Nothing in this folder ships: the site plays the baked
 *  frames. */
import { DepthTexture, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';
import { canvas2d, INK_FRAG, INK_VERT, Kit, paintNoSignal, Rig, tex, v3 } from '../../src/works/list-machines';
import { atlasCell, atlasSize, FRAME_H, FRAME_W, ISO, OUTLINE, snap, unproject } from '../../src/works/machines';

export interface Studio {
  readonly W: number;
  readonly H: number;
  /** a fresh kit for one figure: its parts are numbered from 1, so the ink pass can tell every one of them apart */
  kit(): Kit;
  /** the rig drawn with its pivot on pixel (x, y) of the stage (y down from the top); the stage's pixels */
  shoot(rig: Rig, x: number, y: number): ImageData;
  dispose(): void;
}

export function createStudio(W: number, H: number): Studio {
  const canvas = document.createElement('canvas');
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.setSize(W, H, false);

  // the kit's small pictures, as createMachines paints them; the screens show NO SIGNAL (the calibration bars)
  const { w: AW, h: AH } = atlasSize(0);
  const [atlasC, atlasG] = canvas2d(AW, AH);
  { const c = atlasCell(0); paintNoSignal(atlasG, c.x, c.y, FRAME_W, FRAME_H); }
  const SW = FRAME_W + 4, SH = FRAME_H + 8;
  const [stripC, stripG] = canvas2d(SW, SH);
  stripG.fillStyle = '#0b0b14'; stripG.fillRect(0, 0, SW, SH);
  stripG.drawImage(atlasC, 0, 0, FRAME_W, FRAME_H, 2, 4, FRAME_W, FRAME_H);
  stripG.fillStyle = '#5f63a8';
  for (let x = 1; x < SW; x += 4) { stripG.fillRect(x, 1, 2, 2); stripG.fillRect(x, SH - 3, 2, 2); }
  const [reelC, reelG] = canvas2d(24, 24);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const d = Math.hypot(x + 0.5 - 12, y + 0.5 - 12);
    reelG.fillStyle = d > 10.5 ? '#a9abc9' : d > 9.5 ? '#5f63a8' : d > 4.5 ? (Math.abs(d - 7.2) < 0.5 ? '#2f2f4e' : '#141426') : d > 2.6 ? '#5f63a8' : '#EDEDE6';
    reelG.fillRect(x, y, 1, 1);
  }
  reelG.fillStyle = '#C8FF00'; reelG.fillRect(11, 1, 2, 2);
  const [flopC, flopG] = canvas2d(16, 16);
  flopG.fillStyle = '#151b55'; flopG.fillRect(0, 0, 16, 16);
  flopG.fillStyle = '#EDEDE6'; flopG.fillRect(2, 1, 12, 8);
  flopG.fillStyle = '#8e8e9e'; flopG.fillRect(3, 3, 10, 1); flopG.fillRect(3, 5, 7, 1);
  flopG.fillStyle = '#C8FF00'; flopG.fillRect(3, 7, 3, 1);
  flopG.fillStyle = '#a9abc9'; flopG.fillRect(4, 11, 8, 5);
  flopG.fillStyle = '#151b55'; flopG.fillRect(9, 12, 2, 3);
  const [hueC, hueG] = canvas2d(28, 1);
  ['#C8FF00', '#EDEDE6', '#FF2E63', '#B79CFF', '#2418FF', '#5f63a8', '#C8FF00'].forEach((c, i, a) => { hueG.fillStyle = c; hueG.fillRect(Math.round((i * 28) / a.length), 0, 5, 1); });
  const [eyeC, eyeG] = canvas2d(20, 14);
  eyeG.fillStyle = '#10123f'; eyeG.fillRect(0, 0, 20, 14);
  eyeG.fillStyle = '#151b55'; for (let y = 1; y < 14; y += 2) eyeG.fillRect(0, y, 20, 1);
  for (let y = 0; y < 14; y++) for (let x = 0; x < 20; x++) {
    const px = x + 0.5, py = y + 0.5;
    if (Math.abs(py - 7) >= 5.6 * (1 - ((px - 10) / 10.2) ** 2)) continue;
    const d2 = (px - 10) ** 2 + (py - 7) ** 2;
    eyeG.fillStyle = d2 < 2.4 ? '#060606' : d2 < 11 ? '#C8FF00' : '#EDEDE6';
    eyeG.fillRect(x, y, 1, 1);
  }
  const [faceC, faceG] = canvas2d(9, 7);
  faceG.fillStyle = '#10123f'; faceG.fillRect(0, 0, 9, 7);
  faceG.fillStyle = '#EDEDE6'; faceG.fillRect(2, 2, 1, 2); faceG.fillRect(6, 2, 1, 2); faceG.fillRect(3, 5, 3, 1);
  faceG.fillStyle = '#FF2E63'; faceG.fillRect(1, 4, 1, 1); faceG.fillRect(7, 4, 1, 1);
  const textures = [atlasC, stripC, reelC, flopC, hueC, eyeC, faceC].map(tex);
  const [atlas, strip, reel, floppy, hue, eye, face] = textures;
  const kits: Kit[] = [];
  const kit = (): Kit => { const k = new Kit(atlas, AW, AH, strip, reel, floppy, hue, eye, face); kits.push(k); return k; };

  const scene = new Scene();
  const camera = new OrthographicCamera(0, W, 0, -H, 1, 4000);
  camera.position.set(-ISO.forward[0] * 2000, -ISO.forward[1] * 2000, -ISO.forward[2] * 2000);
  camera.up.set(0, 1, 0);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  const rt = new WebGLRenderTarget(W, H, { minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: true, depthTexture: new DepthTexture(W, H) });
  const inkMat = new ShaderMaterial({
    vertexShader: INK_VERT, fragmentShader: INK_FRAG, depthTest: false, depthWrite: false,
    uniforms: { tCol: { value: rt.texture }, tDepth: { value: rt.depthTexture }, uPx: { value: new Vector2(1 / W, 1 / H) }, uInk: { value: v3(OUTLINE) } },
  });
  const inkScene = new Scene();
  const quad = new Mesh(new PlaneGeometry(2, 2), inkMat);
  quad.frustumCulled = false;
  inkScene.add(quad);
  const inkCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const [, read] = canvas2d(W, H);

  return {
    W, H, kit,
    shoot(rig, x, y) {
      scene.clear();
      scene.add(rig.group);
      const p = snap(unproject(Math.round(x), Math.round(y)));
      rig.group.position.copy(new Vector3(p[0], p[1], p[2]));
      rig.group.updateMatrixWorld(true);
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(inkScene, inkCam);
      read.clearRect(0, 0, W, H);
      read.drawImage(canvas, 0, 0);
      return read.getImageData(0, 0, W, H);
    },
    dispose() {
      rt.dispose();
      for (const k of kits) for (const m of k.mats) m.dispose();
      inkMat.dispose();
      for (const t of textures) t.dispose();
      renderer.dispose();
    },
  };
}
