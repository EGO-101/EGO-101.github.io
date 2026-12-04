/* =====================================================================
   3D sahna: suyuq xrom-titan shar (simplex noise deformatsiya), neon
   halqalar, orbitadagi metall shakllar, zarrachalar va bloom.
   Sichqoncha, skroll va loyihaga hover qilishga javob beradi.
   ===================================================================== */
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const APP = window.APP || { progress: 0, velocity: 0, mouse: { x: 0, y: 0 } };
const ready = () => window.dispatchEvent(new Event("scene:ready"));

try {
  init();
} catch (err) {
  console.warn("[3D] WebGL ishga tushmadi:", err);
  ready();
}

function init() {
  const canvas = document.getElementById("webgl");
  const isMobile = innerWidth < 860;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.25 : 1.6));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060708);
  scene.fog = new THREE.FogExp2(0x060708, 0.045);

  const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 0, 9);

  /* ---------- Studiya muhiti (xrom aks ettirishlari uchun) ---------- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x050608);
  const strip = (w, h, d, color, k, pos, rot = [0, 0, 0]) => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(...pos); mesh.rotation.set(...rot);
    envScene.add(mesh);
  };
  strip(14, 0.2, 6, 0xffffff, 3.2, [0, 7, 0]);             /* tepadagi softbox */
  strip(0.25, 12, 0.25, 0x2ff3ff, 4.5, [-6, 0, -3]);        /* neon ko'k chiziq */
  strip(0.25, 12, 0.25, 0xb06bff, 3.5, [6, 0, -3]);         /* neon binafsha */
  strip(10, 0.12, 0.12, 0xdfe6ee, 2.5, [0, -1.5, -7]);      /* orqa silver chiziq */
  strip(0.15, 6, 6, 0x9aa6b2, 1.6, [7, 2, 4]);            /* titan yon panel */
  strip(0.15, 4, 4, 0xffffff, 1.8, [-7, 3, 5]);
  const envRT = pmrem.fromScene(envScene, 0.035);
  scene.environment = envRT.texture;

  /* ---------- Noise shader bo'laklari ---------- */
  const NOISE = /* glsl */ `
    uniform float uTime; uniform float uAmp; uniform float uFreq;
    uniform vec3 uMouseDir; uniform float uMouseForce;
    vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
    vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
    vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
    vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
    float snoise(vec3 v){
      const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
      vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
      vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
      vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
      i=mod289(i);
      vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
      float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
      vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
      vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
      vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
      vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
      vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
      vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
      vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
      p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
      vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
      return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
    }
    vec3 displace(vec3 p){
      vec3 n=normalize(p);
      float t=uTime;
      float d=snoise(p*uFreq+vec3(0.0,t*0.22,t*0.14))*uAmp;
      d+=snoise(p*uFreq*2.4-vec3(t*0.18))*uAmp*0.32;
      d+=smoothstep(0.55,1.0,dot(n,uMouseDir))*uMouseForce;
      return p+n*d;
    }
  `;

  const uniforms = {
    uTime: { value: 0 }, uAmp: { value: 0.22 }, uFreq: { value: 0.85 },
    uMouseDir: { value: new THREE.Vector3(0, 0, 1) }, uMouseForce: { value: 0 }
  };

  const chrome = new THREE.MeshPhysicalMaterial({
    color: 0xb4bcc6, metalness: 1, roughness: 0.2,
    clearcoat: 1, clearcoatRoughness: 0.08,
    iridescence: 0.45, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 520],
    envMapIntensity: 1.0
  });
  const blobMat = chrome.clone();
  blobMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\n" + NOISE)
      .replace("#include <beginnormal_vertex>", /* glsl */ `
        vec3 dPos = displace(position);
        vec3 tng = normalize(cross(normal, abs(normal.y) > 0.99 ? vec3(1.0,0.0,0.0) : vec3(0.0,1.0,0.0)));
        vec3 btg = normalize(cross(normal, tng));
        float eps = 0.012;
        vec3 pT = displace(position + tng * eps);
        vec3 pB = displace(position + btg * eps);
        vec3 objectNormal = normalize(cross(pT - dPos, pB - dPos));
      `)
      .replace("#include <begin_vertex>", "vec3 transformed = dPos;");
  };

  const root = new THREE.Group();
  scene.add(root);

  const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, isMobile ? 40 : 72), blobMat);
  root.add(blob);

  /* ---------- Neon halqalar ---------- */
  const neonA = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x2ff3ff).multiplyScalar(2.2), transparent: true, opacity: 0.9 });
  const neonB = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xb06bff).multiplyScalar(2.2), transparent: true, opacity: 0.75 });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.007, 8, 220), neonA);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.005, 8, 220), neonB);
  ring1.rotation.set(1.2, 0.3, 0); ring2.rotation.set(-1.0, -0.5, 0.4);
  root.add(ring1, ring2);

  /* Titan halqa (qalin metall) */
  const titanRing = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.045, 24, 200), chrome.clone());
  titanRing.material.color.set(0x8a96a3); titanRing.material.iridescence = 0.9;
  titanRing.rotation.set(1.45, 0, 0.25);
  root.add(titanRing);

  /* ---------- Orbitadagi metall shakllar ---------- */
  const satGeo = [
    new THREE.SphereGeometry(0.16, 48, 48),
    new THREE.TorusGeometry(0.16, 0.06, 24, 64),
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.SphereGeometry(0.09, 32, 32),
    new THREE.TorusKnotGeometry(0.11, 0.035, 120, 16),
    new THREE.IcosahedronGeometry(0.14, 0)
  ];
  const sats = satGeo.map((g, i) => {
    const m = new THREE.Mesh(g, chrome);
    m.userData = { r: 2.0 + (i % 3) * 0.55, speed: 0.18 + i * 0.045, phase: i * 1.7, tilt: (i - 2.5) * 0.35, spin: 0.5 + i * 0.2 };
    root.add(m);
    return m;
  });

  /* ---------- Zarrachalar ---------- */
  const spriteTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,.6)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const COUNT = isMobile ? 900 : 2200;
  const pos = new Float32Array(COUNT * 3), col = new Float32Array(COUNT * 3);
  const palette = [new THREE.Color(0x2ff3ff), new THREE.Color(0xd9dee5), new THREE.Color(0x7b8794), new THREE.Color(0xb06bff)];
  for (let i = 0; i < COUNT; i++) {
    const r = 3 + Math.pow(Math.random(), 0.7) * 14;
    const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th) * 0.7, r * Math.cos(ph) - 4], i * 3);
    const c = palette[Math.random() < 0.55 ? 1 : Math.random() < 0.5 ? 0 : Math.random() < 0.6 ? 2 : 3];
    col.set([c.r, c.g, c.b], i * 3);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    size: 0.06, map: spriteTex, vertexColors: true, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, opacity: 0.85, sizeAttenuation: true
  }));
  scene.add(particles);

  /* ---------- Neon chiroqlar ---------- */
  const lightA = new THREE.PointLight(0x2ff3ff, 12, 12, 2);
  const lightB = new THREE.PointLight(0xb06bff, 9, 12, 2);
  scene.add(lightA, lightB);
  const hoverTarget = new THREE.Color(0x2ff3ff);
  const baseCyan = new THREE.Color(0x2ff3ff);

  /* ---------- Post-processing ---------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), isMobile ? 0.3 : 0.38, 0.5, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---------- Skroll kalit kadrlari ---------- */
  const KF = isMobile
    ? [ { p: 0, x: 0.2, y: 1.2, s: 0.62, amp: 0.2 }, { p: 0.25, x: 0.9, y: 1.4, s: 0.5, amp: 0.3 }, { p: 0.55, x: -0.8, y: 1.3, s: 0.5, amp: 0.26 }, { p: 1, x: 0, y: 1.2, s: 0.6, amp: 0.34 } ]
    : [ { p: 0, x: 1.75, y: 0.35, s: 1.0, amp: 0.22 }, { p: 0.16, x: -3.1, y: 0.6, s: 0.62, amp: 0.3 }, { p: 0.38, x: 2.4, y: -0.1, s: 0.78, amp: 0.26 },
        { p: 0.62, x: 3.6, y: 1.1, s: 0.5, amp: 0.34 }, { p: 0.8, x: 3.6, y: -0.9, s: 0.5, amp: 0.36 }, { p: 1, x: 2.3, y: 0.2, s: 0.95, amp: 0.4 } ];
  const sample = (p) => {
    for (let i = 0; i < KF.length - 1; i++) {
      const a = KF[i], b = KF[i + 1];
      if (p <= b.p) {
        const k = (p - a.p) / (b.p - a.p); const e = k * k * (3 - 2 * k);
        return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, s: a.s + (b.s - a.s) * e, amp: a.amp + (b.amp - a.amp) * e };
      }
    }
    return KF[KF.length - 1];
  };

  /* ---------- Animatsiya sikli ---------- */
  const clock = new THREE.Clock();
  const cur = { x: KF[0].x, y: KF[0].y, s: 0.001, amp: 0.2, rx: 0, ry: 0, force: 0 };
  const mouseV = new THREE.Vector2(), lastMouse = new THREE.Vector2();
  const invQ = new THREE.Quaternion();
  let introScale = 0;
  addEventListener("scene:intro", () => (introScale = 1));
  setTimeout(() => (introScale = 1), 1800);

  const tick = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const k = 1 - Math.pow(0.001, dt);         /* kadrdan mustaqil lerp */
    const target = sample(APP.progress || 0);
    const vel = Math.min(Math.abs(APP.velocity || 0) / 40, 1);

    cur.x += (target.x - cur.x) * k * 1.6;
    cur.y += (target.y - cur.y) * k * 1.6;
    cur.s += (target.s * introScale - cur.s) * k * 1.4;
    cur.amp += (target.amp + vel * 0.25 - cur.amp) * k * 2;

    root.position.set(cur.x, cur.y, 0);
    root.scale.setScalar(Math.max(cur.s, 0.001));

    /* Sichqoncha */
    mouseV.set(APP.mouse.x, APP.mouse.y);
    const speed = mouseV.distanceTo(lastMouse) / Math.max(dt, 0.001);
    lastMouse.copy(mouseV);
    cur.force += (Math.min(speed * 0.05, 0.45) - cur.force) * k * 1.2;
    cur.rx += (-APP.mouse.y * 0.35 - cur.rx) * k;
    cur.ry += (APP.mouse.x * 0.5 - cur.ry) * k;
    blob.rotation.set(cur.rx + t * 0.05, cur.ry + t * 0.12, 0);

    invQ.copy(blob.quaternion).invert();
    uniforms.uMouseDir.value.set(APP.mouse.x - cur.x / 4, APP.mouse.y - cur.y / 3, 0.9).normalize().applyQuaternion(invQ);
    uniforms.uMouseForce.value = cur.force;
    uniforms.uTime.value = t;
    uniforms.uAmp.value = cur.amp;

    ring1.rotation.z = t * 0.25; ring1.rotation.x = 1.2 + Math.sin(t * 0.4) * 0.15 + cur.rx * 0.5;
    ring2.rotation.z = -t * 0.18; ring2.rotation.y = -0.5 + cur.ry * 0.6;
    titanRing.rotation.z = 0.25 + t * 0.1; titanRing.rotation.y = cur.ry * 0.4;

    sats.forEach((m) => {
      const u = m.userData, a = t * u.speed + u.phase;
      m.position.set(Math.cos(a) * u.r, Math.sin(a * 1.3) * 0.6 + Math.sin(a) * u.tilt, Math.sin(a) * u.r * 0.6);
      m.rotation.x = t * u.spin; m.rotation.y = t * u.spin * 0.7;
    });

    particles.rotation.y = t * 0.012 + APP.mouse.x * 0.05;
    particles.rotation.x = APP.mouse.y * 0.03;
    particles.position.y = (APP.progress || 0) * 4;

    /* Neon chiroqlar aylanadi; loyiha hoverida rang o'zgaradi */
    if (APP.hoverColor) hoverTarget.set(APP.hoverColor); else hoverTarget.copy(baseCyan);
    lightA.color.lerp(hoverTarget, k * 2);
    neonA.color.copy(lightA.color).multiplyScalar(2.2);
    lightA.position.set(cur.x + Math.cos(t * 0.6) * 3, cur.y + Math.sin(t * 0.8) * 2, 2.5);
    lightB.position.set(cur.x + Math.cos(t * 0.5 + 3) * 3, cur.y - 1.5, 2 + Math.sin(t * 0.5) * 1.5);

    camera.position.x += (APP.mouse.x * 0.35 - camera.position.x) * k;
    camera.position.y += (APP.mouse.y * 0.25 - camera.position.y) * k;
    camera.lookAt(0, 0, 0);

    composer.render();
    requestAnimationFrame(tick);
  };

  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    composer.setSize(innerWidth, innerHeight);
  });

  /* Shaderlarni oldindan kompilyatsiya qilib, keyin sahifani ochamiz */
  renderer.compile(scene, camera);
  composer.render();
  requestAnimationFrame(() => { ready(); tick(); });
}
