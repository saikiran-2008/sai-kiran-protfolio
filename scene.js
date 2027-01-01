import React, { useEffect, useRef, useState, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import htm from 'htm';
import gsap from 'gsap';
const html = htm.bind(React.createElement);
const stage = document.querySelector('#stage');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const small = innerWidth < 800;
const mouse = { x: 0, y: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; });

function useAction() {
  const [act, set] = useState('Wave');
  useEffect(() => {
    let t = setTimeout(() => set('Talk'), 2500), u = setTimeout(() => set('Idle'), 6000);
    const on = e => { clearTimeout(t); clearTimeout(u); set(e.detail); t = setTimeout(() => set('Idle'), 3500); };
    addEventListener('avatar', on);
    return () => { removeEventListener('avatar', on); clearTimeout(t); clearTimeout(u); };
  }, []);
  return act;
}

// Your real avatar: static/models/avatar.glb with clips Idle, Wave, Walk, Talk
function Model({ act }) {
  const { scene, animations } = useGLTF('/static/models/avatar.glb');
  const { actions } = useAnimations(animations, scene);
  const last = useRef({ base: new THREE.Quaternion(), out: new THREE.Quaternion() });
  useEffect(() => {
    const a = actions[act] || actions.Idle;
    a?.reset().fadeIn(.3).play();
    return () => a?.fadeOut(.3);
  }, [act, actions]);
  useFrame(({ clock }) => {
    const head = scene.getObjectByName('Head') || scene.getObjectByName('mixamorigHead');
    if (head) {
      const { base, out } = last.current;
      if (head.quaternion.equals(out)) head.quaternion.copy(base);
      base.copy(head.quaternion);
      head.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(mouse.y * .25, mouse.x * .45, 0)));
      out.copy(head.quaternion);
    }
    const blink = clock.elapsedTime % 4 < .12 ? 1 : 0;
    scene.traverse(o => ['eyeBlinkLeft', 'eyeBlinkRight'].forEach(k => {
      const i = o.morphTargetDictionary?.[k];
      if (i !== undefined) o.morphTargetInfluences[i] = blink;
    }));
  });
  return html`<primitive object=${scene} />`;
}

const Part = ({ g, a, c, ...p }) => html`<mesh ...${p}>${React.createElement(g, { args: a })}<meshStandardMaterial color=${c} roughness=${.7} /></mesh>`;
const skin = '#a96f4f', hair = '#0d0b0b', hoodie = '#f1f1f4', jeans = '#31558f';

// Stylised stand-in, not a likeness
function Standin({ act }) {
  const body = useRef(), head = useRef(), mouth = useRef(), eyes = useRef(), arms = useRef([]), legs = useRef([]);
  useFrame(({ clock }) => {
    const t = calm ? 0 : clock.elapsedTime, walk = act === 'Walk', talk = act === 'Talk', lerp = THREE.MathUtils.lerp;
    body.current.position.x = lerp(body.current.position.x, walk ? Math.sin(t * 1.5) * .6 : 0, .05);
    body.current.position.y = Math.sin(t * 2) * .012;
    body.current.rotation.y = lerp(body.current.rotation.y, walk ? Math.sign(Math.cos(t * 1.5)) * 1.2 : mouse.x * .25, .08);
    head.current.rotation.set(mouse.y * .25, mouse.x * .45, 0);
    eyes.current.scale.y = t % 4 > 3.88 ? .1 : 1;
    mouth.current.scale.y = talk ? 1 + Math.abs(Math.sin(t * 11)) * 2.5 : 1;
    arms.current.forEach((a, i) => {
      const s = i ? 1 : -1, wave = act === 'Wave' && i === 1;
      a.rotation.z = lerp(a.rotation.z, wave ? 2.6 + Math.sin(t * 9) * .3 : s * (talk ? .35 + Math.sin(t * 4 + i) * .15 : .12), .1);
      a.rotation.x = walk ? s * Math.sin(t * 7) * .6 : talk ? -.4 : 0;
    });
    legs.current.forEach((l, i) => l.rotation.x = walk ? (i ? -1 : 1) * Math.sin(t * 7) * .5 : 0);
  });
  return html`<group ref=${body}>
    <${Part} g="capsuleGeometry" a=${[.38, .6, 6, 16]} c=${hoodie} position=${[0, 1.35, 0]} scale=${[1, 1, .7]} />
    <${Part} g="torusGeometry" a=${[.2, .08, 8, 24]} c=${hoodie} position=${[0, 1.9, 0]} rotation=${[1.57, 0, 0]} />
    ${[-1, 1].map((s, i) => html`<group key=${'a' + i} ref=${e => arms.current[i] = e} position=${[s * .45, 1.72, 0]}>
      <${Part} g="capsuleGeometry" a=${[.11, .6, 4, 12]} c=${hoodie} position=${[0, -.38, 0]} />
      <${Part} g="sphereGeometry" a=${[.1, 12, 12]} c=${skin} position=${[0, -.82, 0]} /></group>`)}
    ${[-1, 1].map((s, i) => html`<group key=${'l' + i} ref=${e => legs.current[i] = e} position=${[s * .18, .95, 0]}>
      <${Part} g="capsuleGeometry" a=${[.14, .62, 4, 12]} c=${jeans} position=${[0, -.43, 0]} />
      <${Part} g="boxGeometry" a=${[.24, .13, .4]} c="#ddd" position=${[0, -.9, .08]} /></group>`)}
    <group ref=${head} position=${[0, 2.24, 0]}>
      <${Part} g="sphereGeometry" a=${[.3, 32, 32]} c=${skin} scale=${[.95, 1.12, .95]} />
      <${Part} g="sphereGeometry" a=${[.315, 32, 16, 0, 6.29, 0, 1.15]} c=${hair} position=${[0, .045, -.01]} rotation=${[-.25, 0, 0]} scale=${[1, 1.12, 1]} />
      <${Part} g="sphereGeometry" a=${[.292, 32, 16, 0, 3.14, 2.15, .75]} c="#2a1b17" scale=${[.97, 1.14, 1]} />
      <group ref=${eyes} position=${[0, .04, .275]}>${[-.1, .1].map(x => html`<${Part} key=${x} g="sphereGeometry" a=${[.032, 12, 12]} c=${hair} position=${[x, 0, 0]} />`)}</group>
      <${Part} g="boxGeometry" a=${[.13, .022, .02]} c=${hair} position=${[0, -.09, .285]} />
      <mesh ref=${mouth} position=${[0, -.135, .28]}><boxGeometry args=${[.09, .018, .02]} /><meshStandardMaterial color="#5a2a28" /></mesh>
    </group></group>`;
}

function World() {
  const act = useAction(), dust = useRef();
  const [points] = useState(() => Float32Array.from({ length: small ? 450 : 1200 }, () => (Math.random() - .5) * 12));
  useFrame(({ camera }, d) => {
    if (!calm) dust.current.rotation.y += d * .03;
    camera.position.x += (mouse.x * .35 - camera.position.x) * .04;
    camera.lookAt(0, 1.35, 0);
  });
  return html`<${React.Fragment}>
    <hemisphereLight args=${['#dfe6ff', '#1a1038', 1.4]} />
    <directionalLight position=${[2, 4, 5]} intensity=${1.4} />
    <pointLight position=${[-2, 2, 0]} color="#367cff" intensity=${15} />
    <pointLight position=${[2, 2, -1]} color="#a257ff" intensity=${18} />
    <${Suspense} fallback=${null}>${stage.dataset.model ? html`<${Model} act=${act} />` : html`<${Standin} act=${act} />`}<//>
    <mesh rotation=${[-1.57, 0, 0]}><torusGeometry args=${[1.1, .015, 8, 80]} /><meshBasicMaterial color="#7657ff" /></mesh>
    <gridHelper args=${[12, 24, '#3b2c8f', '#141a3d']} position=${[0, -.02, 0]} />
    ${[[-1.5, 2.3], [1.5, 1.7], [-1.3, .7]].map(([x, y], i) => html`<${Float} key=${i} speed=${calm ? 0 : 2} position=${[x, y, -1]}>
      <mesh><icosahedronGeometry args=${[.22, 0]} /><meshBasicMaterial color=${i % 2 ? '#a257ff' : '#367cff'} wireframe /></mesh><//>`)}
    <points ref=${dust}><bufferGeometry><bufferAttribute attach="attributes-position" array=${points} count=${points.length / 3} itemSize=${3} /></bufferGeometry><pointsMaterial size=${.025} color="#8fa2ff" /></points>
  <//>`;
}

class Safe extends React.Component {
  state = {};
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? html`<p class="fallback">3D view unavailable on this device.</p>` : this.props.children; }
}

const probe = document.createElement('canvas');
if (probe.getContext('webgl2')) {
  createRoot(document.querySelector('#scene')).render(html`<${Safe}><${Canvas} dpr=${[1, small ? 1.5 : 2]} camera=${{ position: [0, 1.6, 4.6], fov: 40 }}><${World} /><//><//>`);
  if (!calm) gsap.from('.hero > *, .bubble', { y: 30, opacity: 0, stagger: .12, duration: .8 });
}
