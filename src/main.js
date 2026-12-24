import * as THREE from 'three';
import gsap from 'gsap';
import { buildSite } from './cards.js';
import { createAnamorphic } from './anamorphic.js';
import './styles.css';

const $ = (s) => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'teamred.intro';
const LINES = ['ALL FILES ARE FOR EDUCATIONAL PURPOSES ONLY', 'NEVER MEANT TO BE SOLD', '- TEAM RED'];

buildSite();
$('#top').onclick = () => scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
$('#replay').onclick = () => { try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } scrollTo(0, 0); location.reload(); };

function revealSite() {
  document.body.classList.remove('locked');
  $('#site').hidden = false;
  $('#hud').hidden = false;
}

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  console.warn('WebGL unavailable:', e);
}
if (renderer) initScene(); else { document.body.classList.add('nogl'); revealSite(); }

function initScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030203);
  scene.fog = new THREE.FogExp2(0x050103, 0.018);
  const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
  cam.position.set(0, 0, 10);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const size = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
  };
  size();