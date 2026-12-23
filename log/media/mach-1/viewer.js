// The 3D window on the home page: the robot model, and on request a 3D scan of the real robot.
// Small, it turns slowly on its own and does not take drags, so it never traps page scrolling.
// Clicked, it grows to fill the window and can be turned and zoomed.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildRobot, SHOULDER, UPPER, GRIP_LENGTH } from './robot.js';

const SCALE = 0.002;                       // scene units per millimetre (the model is in mm)
const SCAN = { url: new URL('./scan.splat', import.meta.url).href, bytes: 10258208 };
const $ = (id) => document.getElementById(id);
const stage = $('m3d-stage'), btn = $('m3d-shell'), openBtn = $('m3d-open'), closeBtn = $('m3d-close');
const backdrop = $('m3d-backdrop'), note = $('m3d-note');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf5f4ef);
const camera = new THREE.PerspectiveCamera(40, 1, 0.02, 100);
camera.position.set(1.5, 1.05, 1.8);
const renderer = new THREE.WebGLRenderer({ canvas: $('m3d-canvas'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.45, 0.1);
controls.enableDamping = true;
controls.minDistance = 0.5; controls.maxDistance = 6;
controls.maxPolarAngle = Math.PI / 2 - 0.02;   // stay above the floor
controls.autoRotateSpeed = 1.2;
controls.enabled = false;                      // until it is opened large
controls.autoRotate = !calm;
controls.addEventListener('start', () => { controls.autoRotate = false; });

scene.add(new THREE.AmbientLight(0xffffff, 1.5));
const sun = new THREE.DirectionalLight(0xfff8f0, 2.4); sun.position.set(3.5, 8, 3); scene.add(sun);
const fill = new THREE.DirectionalLight(0xe8f0ff, 0.6); fill.position.set(-3, 4, -2); scene.add(fill);
const grid = new THREE.GridHelper(20, 40, 0xb8b5ae, 0xc6c3bb);
grid.material.opacity = 0.55; grid.material.transparent = true; scene.add(grid);

const rig = new THREE.Group();             // the whole robot, standing on the floor
rig.scale.setScalar(SCALE);
scene.add(rig);

function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage); resize();

// Two-link arm: put the gripper at a rest position (mm: height, distance ahead), elbow kept high.
function poseArm(model, y, z) {
    const L1 = Math.hypot(UPPER.z, UPPER.y), L2 = GRIP_LENGTH, LEAN = Math.atan2(UPPER.z, UPPER.y);
    const tz = z - SHOULDER.z, ty = y - SHOULDER.y;
    const d = Math.min(Math.max(Math.hypot(tz, ty), Math.abs(L1 - L2) + 2), L1 + L2 - 2);
    const toward = Math.atan2(tz, ty);
    const U = toward - Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
    const F = Math.atan2(Math.sin(toward) * d - Math.sin(U) * L1, Math.cos(toward) * d - Math.cos(U) * L1);
    model.upper.rotation.x = U - LEAN;
    model.fore.rotation.x = F - (U - LEAN);
}

// The scan is 10 MB, so it is fetched only when someone asks to see it.
let scan = null, scanOn = false, scanSort = 0;
async function loadScan(progress) {
    const GS = await import('https://cdn.jsdelivr.net/npm/@mkkellogg/gaussian-splats-3d@0.4.7/build/gaussian-splats-3d.module.min.js');
    // Fetched here, not by the library: a host that compresses the file reports the compressed
    // size, and the library takes that for the file size and fails.
    const res = await fetch(SCAN.url);
    if (!res.ok) throw new Error(SCAN.url + ': ' + res.status);
    const reader = res.body.getReader(), chunks = [];
    for (let got = 0; ;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); got += value.length;
        progress(Math.min(99, Math.round((got / SCAN.bytes) * 100)));
    }
    const viewer = new GS.DropInViewer({
        gpuAcceleratedSort: false,
        sharedMemoryForWorkers: false,     // needs headers a plain static host does not send
        dynamicScene: true,
        sphericalHarmonicsDegree: 0,
        sceneRevealMode: GS.SceneRevealMode.Instant,
    });
    const url = URL.createObjectURL(new Blob(chunks));
    await viewer.addSplatScene(url, { format: GS.SceneFormat.Splat, showLoadingUI: false, progressiveLoad: false });
    URL.revokeObjectURL(url);
    scene.add(viewer);
    return viewer;
}
function showScan(on) {
    scanOn = on;
    if (scan) {
        scan.visible = on;
        const s = scan.getSplatScene(0);   // the scan is in the model's millimetres: place it like the model
        rig.updateMatrixWorld(true);
        rig.matrixWorld.decompose(s.position, s.quaternion, s.scale);
    }
    rig.visible = !on;
    scanSort = 0;
    btn.textContent = on ? 'Put the shell back on' : 'Take the shell off';
    btn.setAttribute('aria-pressed', String(on));
}
btn.addEventListener('click', async () => {
    if (!scan) {
        btn.disabled = true;
        try { scan = await loadScan((p) => { btn.textContent = 'Loading the scan… ' + p + '%'; }); }
        catch (e) { console.error(e); btn.textContent = 'The scan could not be loaded'; return; }
        btn.disabled = false;
        showScan(true);
    } else showScan(!scanOn);
});

// Small in the page, or large over it.
function setLarge(on) {
    stage.classList.toggle('m3d-large', on);
    backdrop.hidden = !on;
    openBtn.hidden = on; closeBtn.hidden = !on; note.hidden = !on;
    controls.enabled = on;
    if (!on) controls.autoRotate = !calm;
    document.documentElement.style.overflow = on ? 'hidden' : '';   // the page behind stays put
    resize();
    (on ? closeBtn : openBtn).focus();
}
openBtn.addEventListener('click', () => setLarge(true));
closeBtn.addEventListener('click', () => setLarge(false));
backdrop.addEventListener('click', () => setLarge(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && stage.classList.contains('m3d-large')) setLarge(false); });

buildRobot(renderer).then((model) => {
    rig.add(model.root);
    poseArm(model, 484, 302);
    btn.disabled = false; btn.textContent = 'Take the shell off';
}).catch((e) => { console.error(e); btn.textContent = 'The model could not be loaded'; });

let last = performance.now();
function frame(now) {
    const dt = (now - last) / 1000; last = now;
    controls.update();
    if (scanOn && scan && (scanSort -= dt) <= 0) { scanSort = 0.25; scan.viewer.runSplatSort(true, true); }
    renderer.render(scene, camera);
}
// Draw only while it is on screen.
new IntersectionObserver(([e]) => {
    last = performance.now();
    renderer.setAnimationLoop(e.isIntersecting ? frame : null);
}).observe(stage);
