// Leher gitar 3D dari sudut pandang pemain: nut di kiri, senar E rendah paling dekat.

import * as THREE from 'three';
import { SHAPES } from './chords.js';

export const FINGER_COLORS = { 1: '#e2542c', 2: '#17a398', 3: '#f0ad1f', 4: '#8a63d2' };

const SCALE = 21; // panjang senar
const GAP = 0.5; // jarak antarsenar
const FRETS = 9;
const DOT = 0.23;
const fretX = (n) => SCALE * (1 - 2 ** (-n / 12));
const stringZ = (s) => (2.5 - s) * GAP;
const pressX = (f) => fretX(f) - 0.4 * (fretX(f) - fretX(f - 1));
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

function woodTexture(base, dark, light) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * c.height;
    g.strokeStyle = Math.random() < 0.65 ? dark : light;
    g.globalAlpha = 0.06 + Math.random() * 0.2;
    g.lineWidth = 0.5 + Math.random() * 1.8;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(340, y + Math.random() * 10 - 5, 680, y + Math.random() * 10 - 5, 1024, y + Math.random() * 6 - 3);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function numberTexture(n) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#2a1206';
  g.font = '800 96px "Bricolage Grotesque Variable", system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(n, 64, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Satu jari: dua ujung bulat dan badan di antaranya, supaya bisa memanjang saat menekan beberapa senar. */
class Finger {
  constructor(number, scene) {
    this.material = new THREE.MeshStandardMaterial({
      color: FINGER_COLORS[number],
      emissive: FINGER_COLORS[number],
      emissiveIntensity: 0.15,
      roughness: 0.38,
      transparent: true,
    });
    const cap = new THREE.CylinderGeometry(DOT, DOT, 0.16, 40);
    this.a = new THREE.Mesh(cap, this.material);
    this.b = new THREE.Mesh(cap, this.material);
    this.body = new THREE.Mesh(new THREE.BoxGeometry(DOT * 2, 0.158, 1), this.material);
    this.label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.4, 0.4),
      new THREE.MeshBasicMaterial({ map: numberTexture(number), transparent: true, depthWrite: false }),
    );
    this.label.rotation.x = -Math.PI / 2;
    this.label.renderOrder = 1; // angka selalu digambar di atas jarinya
    this.group = new THREE.Group();
    this.group.add(this.a, this.b, this.body, this.label);
    for (const m of [this.a, this.b, this.body]) m.castShadow = true;
    scene.add(this.group);
    this.now = { x: 0, from: 0, to: 0, alpha: 0 };
    this.start = this.goal = { ...this.now };
    this.t = 1;
    this.delay = 0;
    this.moving = false;
  }

  aim(spec, delay, instant) {
    this.start = { ...this.now };
    if (spec) {
      this.goal = { x: pressX(spec.fret), from: stringZ(spec.from), to: stringZ(spec.to), alpha: 1 };
      if (this.start.alpha < 0.05) this.start = { ...this.goal, alpha: 0 };
    } else {
      this.goal = { ...this.now, alpha: 0 };
    }
    this.moving = Object.keys(this.goal).some((k) => Math.abs(this.goal[k] - this.start[k]) > 0.01);
    this.t = instant || !this.moving ? 1 : 0;
    this.delay = delay;
    if (this.t === 1) this.now = { ...this.goal };
  }

  tick(dt, glow, pulse, calm) {
    if (this.t < 1) {
      if (this.delay > 0) this.delay -= dt;
      else this.t = Math.min(1, this.t + dt / (calm ? 0.2 : 0.5));
      const e = ease(this.t);
      for (const k of Object.keys(this.goal)) this.now[k] = this.start[k] + (this.goal[k] - this.start[k]) * e;
    }
    const { x, from, to, alpha } = this.now;
    this.group.visible = alpha > 0.02;
    const lift = calm ? 0 : Math.sin(Math.PI * this.t) * 0.7;
    this.group.position.set(x, 0.17 + lift, 0);
    this.a.position.z = from;
    this.b.position.z = to;
    this.body.position.z = (from + to) / 2;
    this.body.scale.z = Math.max(0.001, Math.abs(from - to));
    this.label.position.set(0, 0.09, (from + to) / 2);
    const s = 1 + pulse * 0.16;
    this.a.scale.set(s, 1, s);
    this.b.scale.set(s, 1, s);
    this.material.opacity = this.label.material.opacity = alpha;
    this.material.emissiveIntensity = 0.12 + glow * 0.4;
  }
}

export class Stage {
  constructor(canvas) {
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
    this.clock = new THREE.Timer();
    this.glow = 0;
    this.pulse = 0;
    this.chord = null;
    this.reach = 4;
    this.pan = 0;
    this.panGoal = 0;
    this.#lights();
    this.#neck();
    this.#strings();
    this.#nutMarks();
    this.fingers = new Map([1, 2, 3, 4].map((n) => [n, new Finger(n, this.scene)]));
    new ResizeObserver(() => this.#resize()).observe(canvas);
    this.#resize();
    this.renderer.setAnimationLoop((t) => this.#tick(t));
  }

  /** Pindahkan jari ke bentuk kunci. */
  setChord(name, { instant = false } = {}) {
    this.chord = name;
    const shape = SHAPES[name];
    const byNumber = new Map(shape.fingers.map((f) => [f.finger, f]));
    let order = 0;
    for (const [n, finger] of this.fingers) {
      finger.aim(byNumber.get(n), order * 0.06, instant);
      if (finger.moving) order++;
    }
    // Kunci palang di fret tinggi: kamera ikut bergeser supaya jarinya tetap terlihat.
    this.reach = Math.max(...shape.frets);
    this.#aimCamera();
    if (instant) this.pan = this.panGoal;
    shape.frets.forEach((f, s) => {
      this.strings[s].fret = f ?? 0;
      this.strings[s].muted = f === null;
      this.marks[s].open.visible = f === 0;
      this.marks[s].mute.visible = f === null;
    });
  }

  /** Angkat semua jari. */
  clear() {
    this.chord = null;
    for (const finger of this.fingers.values()) finger.aim(null, 0, false);
    this.strings.forEach((s, i) => {
      s.fret = 0;
      s.muted = false;
      this.marks[i].open.visible = this.marks[i].mute.visible = false;
    });
  }

  strum(strength = 1, up = false) {
    this.glow = 1;
    this.strings.forEach((s, i) => {
      if (!s.muted) {
        s.amp = strength;
        s.wait = (up ? 5 - i : i) * 0.012;
      }
    });
  }

  /** Belum cocok: titik jari berdenyut pelan. */
  nudge() {
    this.pulse = 1;
  }

  #lights() {
    this.scene.add(new THREE.HemisphereLight('#fff3dc', '#7a5637', 1.5));
    const key = new THREE.DirectionalLight('#fff1d6', 2.6);
    key.position.set(-2, 8, 4);
    key.target.position.set(2.5, 0, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -7, right: 9, top: 6, bottom: -6 });
    key.shadow.radius = 5;
    this.warm = new THREE.PointLight('#ffb347', 0, 12);
    this.warm.position.set(3, 2.4, 0.6);
    this.scene.add(key, key.target, this.warm);
  }

  #neck() {
    const width = GAP * 5 + 0.55;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(SCALE, 0.3, width),
      new THREE.MeshStandardMaterial({ map: woodTexture('#4a2a1c', '#1d0d07', '#7d4a2f'), roughness: 0.62 }),
    );
    board.position.set(SCALE / 2, -0.15, 0);
    board.receiveShadow = true;
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(SCALE + 0.2, 0.5, width - 0.06),
      new THREE.MeshStandardMaterial({ map: woodTexture('#a8683a', '#6f3e1d', '#cf9560'), roughness: 0.5 }),
    );
    back.position.set(SCALE / 2 - 0.1, -0.54, 0);

    const outline = new THREE.Shape();
    const w = width / 2;
    outline.moveTo(0, -w + 0.05);
    outline.lineTo(-0.9, -w - 0.4);
    outline.lineTo(-6, -w - 0.3);
    outline.lineTo(-6, w + 0.3);
    outline.lineTo(-0.9, w + 0.4);
    outline.lineTo(0, w - 0.05);
    const head = new THREE.Mesh(
      new THREE.ExtrudeGeometry(outline, { depth: 0.4, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 }),
      new THREE.MeshStandardMaterial({ color: '#5a3320', roughness: 0.45 }),
    );
    head.rotation.set(Math.PI / 2, 0.09, 0);
    head.position.set(-0.12, -0.12, 0);
    head.receiveShadow = true;

    const nut = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.42, width),
      new THREE.MeshStandardMaterial({ color: '#f4ead2', roughness: 0.4 }),
    );
    nut.position.set(-0.08, -0.09, 0);
    nut.castShadow = true;
    this.scene.add(board, back, head, nut);

    const metal = new THREE.MeshStandardMaterial({ color: '#e6dfd0', metalness: 0.85, roughness: 0.28 });
    const wire = new THREE.CylinderGeometry(0.045, 0.045, width, 12);
    const pearl = new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: 0.25, metalness: 0.1 });
    for (let n = 1; n <= FRETS + 4; n++) {
      const fret = new THREE.Mesh(wire, metal);
      fret.rotation.x = Math.PI / 2;
      fret.position.set(fretX(n), 0.01, 0);
      this.scene.add(fret);
      if (![3, 5, 7, 9].includes(n)) continue;
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 32), pearl);
      dot.position.set((fretX(n) + fretX(n - 1)) / 2, 0, 0);
      dot.receiveShadow = true;
      this.scene.add(dot);
    }
  }

  #strings() {
    this.strings = [0.036, 0.031, 0.026, 0.021, 0.016, 0.013].map((radius, s) => {
      const uniforms = { uAmp: { value: 0 }, uPhase: { value: 0 }, uFret: { value: 0 } };
      const material = new THREE.MeshStandardMaterial({
        color: s < 3 ? '#c98f4e' : '#e9e4da',
        emissive: '#ff9d2e',
        emissiveIntensity: 0,
        metalness: 0.7,
        roughness: 0.3,
      });
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = `uniform float uAmp, uPhase, uFret;\n${shader.vertexShader}`.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float along = clamp((position.x - uFret) / (${SCALE.toFixed(1)} - uFret), 0.0, 1.0);
          float wave = uAmp * sin(3.14159 * along) * sin(uPhase);
          transformed.z += wave;
          transformed.y += wave * 0.35;`,
        );
      };
      const geometry = new THREE.CylinderGeometry(radius, radius, SCALE + 5, 8, 160, true);
      geometry.rotateZ(Math.PI / 2);
      geometry.translate((SCALE - 5) / 2, 0, 0);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(0, 0.12, stringZ(s));
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      return { mesh, material, uniforms, amp: 0, wait: 0, fret: 0, muted: false, speed: 70 + s * 9 };
    });
  }

  #nutMarks() {
    const openMat = new THREE.MeshBasicMaterial({ color: '#ffe9bd' });
    const muteMat = new THREE.MeshBasicMaterial({ color: '#c9a98c' });
    this.marks = this.strings.map((_, s) => {
      const open = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.032, 12, 36), openMat);
      open.rotation.x = Math.PI / 2;
      const mute = new THREE.Group();
      for (const a of [1, -1]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.055), muteMat);
        bar.rotation.y = (a * Math.PI) / 4;
        mute.add(bar);
      }
      for (const m of [open, mute]) {
        m.position.set(-0.52, 0.2, stringZ(s));
        this.scene.add(m);
      }
      return { open, mute };
    });
  }

  #resize() {
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Fret 0 sampai 4 harus selalu muat, di layar lebar maupun HP tegak.
    const halfV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const distance = Math.max(3.05 / (halfV * this.camera.aspect), 2.05 / halfV);
    this.distance = distance;
    this.halfWidth = halfV * this.camera.aspect * distance;
    this.camera.updateProjectionMatrix();
    this.#aimCamera();
    this.pan = this.panGoal;
    this.#placeCamera();
  }

  #aimCamera() {
    this.panGoal = Math.max(0, pressX(Math.max(4, this.reach)) + 0.5 - (1.95 + this.halfWidth * 0.94));
  }

  #placeCamera() {
    const look = new THREE.Vector3(1.95 + this.pan, 0, 0.05);
    this.camera.position.copy(look).add(new THREE.Vector3(0, 0.84, 0.54).multiplyScalar(this.distance));
    this.camera.lookAt(look);
  }

  #tick(time) {
    this.clock.update(time);
    const dt = Math.min(0.25, this.clock.getDelta());
    this.glow *= Math.exp(-dt * 2.6);
    this.pulse *= Math.exp(-dt * 3.2);
    this.warm.intensity = this.glow * 26;
    if (Math.abs(this.panGoal - this.pan) > 0.002) {
      this.pan += (this.panGoal - this.pan) * (this.calm ? 1 : 1 - Math.exp(-dt * 7));
      this.#placeCamera();
    }
    for (const s of this.strings) {
      if (s.wait > 0) {
        s.wait -= dt;
        continue;
      }
      s.amp *= Math.exp(-dt * 2.2);
      s.uniforms.uAmp.value = this.calm ? 0 : s.amp * 0.1;
      s.uniforms.uPhase.value += dt * s.speed;
      s.uniforms.uFret.value = s.fret ? pressX(s.fret) : 0;
      s.material.emissiveIntensity = s.amp * 0.9;
    }
    for (const f of this.fingers.values()) f.tick(dt, this.glow, this.pulse, this.calm);
    this.renderer.render(this.scene, this.camera);
  }
}
