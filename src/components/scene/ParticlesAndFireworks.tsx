import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CENTRAL_FLOWERBED_RADIUS } from '../../utils/gardenLayout';
import { getGlowTexture, getHeartTexture, getPetalTexture } from '../../utils/proceduralTextures';
import { inputState, useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../../audio/SoundEngine';

interface Props {
  highQuality: boolean;
}

interface FireworkParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  color: THREE.Color;
  age: number;
  life: number;
  size: number;
}

interface HeartParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  phase: number;
}

const FW_COUNT = 1100;
const HEART_COUNT = 64;
const FOUNTAIN_COUNT = 340;

export function ParticlesAndFireworks({ highQuality }: Props) {
  const fireflyCount = highQuality ? 160 : 85;
  const petalCount = highQuality ? 210 : 110;

  const fireflyRef = useRef<THREE.Points>(null);
  const petalRef = useRef<THREE.Points>(null);
  const fwRef = useRef<THREE.Points>(null);
  const heartRef = useRef<THREE.Points>(null);
  const fountainRef = useRef<THREE.Points>(null);

  const glowTex = useMemo(() => getGlowTexture('#FFE9A8', 'rgba(255,213,110,0.28)'), []);
  const petalTex = useMemo(() => getPetalTexture(), []);
  const heartTex = useMemo(() => getHeartTexture(), []);

  // Pre-allocated firefly positions & seeds
  const fireflies = useMemo(() => {
    const pos = new Float32Array(fireflyCount * 3);
    const base = new Float32Array(fireflyCount * 3);
    const phase = new Float32Array(fireflyCount);
    for (let i = 0; i < fireflyCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.5 + Math.random() * 23;
      const x = Math.cos(a) * r;
      const y = 0.45 + Math.random() * 3.8;
      const z = Math.sin(a) * r;
      base[i * 3] = pos[i * 3] = x;
      base[i * 3 + 1] = pos[i * 3 + 1] = y;
      base[i * 3 + 2] = pos[i * 3 + 2] = z;
      phase[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geo, base, phase };
  }, [fireflyCount]);

  // Slowly falling rose petals
  const petals = useMemo(() => {
    const pos = new Float32Array(petalCount * 3);
    const speed = new Float32Array(petalCount);
    const phase = new Float32Array(petalCount);
    for (let i = 0; i < petalCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 34;
      pos[i * 3 + 1] = Math.random() * 14;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 34;
      speed[i] = 0.35 + Math.random() * 0.55;
      phase[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geo, speed, phase };
  }, [petalCount]);

  // Firework particle pool
  const fwPool = useMemo(() => {
    const list: FireworkParticle[] = [];
    const pos = new Float32Array(FW_COUNT * 3);
    const col = new Float32Array(FW_COUNT * 3);
    for (let i = 0; i < FW_COUNT; i++) {
      pos[i * 3 + 1] = -999;
      list.push({
        active: false,
        pos: new THREE.Vector3(0, -999, 0),
        vel: new THREE.Vector3(),
        color: new THREE.Color('#FFD58A'),
        age: 0,
        life: 1,
        size: 0.4,
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { list, geo, pos, col };
  }, []);

  // Heart particle pool for Hug / Kiss / Propose / Finale
  const heartPool = useMemo(() => {
    const list: HeartParticle[] = [];
    const pos = new Float32Array(HEART_COUNT * 3);
    for (let i = 0; i < HEART_COUNT; i++) {
      pos[i * 3 + 1] = -999;
      list.push({
        active: false,
        pos: new THREE.Vector3(0, -999, 0),
        vel: new THREE.Vector3(),
        age: 0,
        life: 1,
        phase: Math.random() * Math.PI * 2,
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { list, geo, pos };
  }, []);

  // Twin sparkling fountain fireworks flanking the central circular flower bed during finale
  const fountainPool = useMemo(() => {
    const list: FireworkParticle[] = [];
    const pos = new Float32Array(FOUNTAIN_COUNT * 3);
    const col = new Float32Array(FOUNTAIN_COUNT * 3);
    for (let i = 0; i < FOUNTAIN_COUNT; i++) {
      pos[i * 3 + 1] = -999;
      list.push({
        active: false,
        pos: new THREE.Vector3(0, -999, 0),
        vel: new THREE.Vector3(),
        color: new THREE.Color('#FFE094'),
        age: 0,
        life: 1,
        size: 0.25,
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { list, geo, pos, col };
  }, []);

  const spawnFireworkBurst = (origin?: THREE.Vector3) => {
    const palettes = [
      ['#FFD58A', '#FF8FB1', '#FFF6EC'],
      ['#FF5C8A', '#FFD166', '#FFACC5'],
      ['#93C5FD', '#FFD58A', '#F9A8D4'],
      ['#FDBA74', '#FB7185', '#FFF8EF'],
      ['#C4B5FD', '#FFD58A', '#FFACC5'],
    ];
    const pal = palettes[Math.floor(Math.random() * palettes.length)];
    const center =
      origin ||
      new THREE.Vector3(
        (Math.random() - 0.5) * 18,
        7.8 + Math.random() * 4.5,
        -12 - Math.random() * 8,
      );

    soundEngine.playFireworkBurst(0.85);

    let spawned = 0;
    const burstSize = 95;
    for (let i = 0; i < FW_COUNT && spawned < burstSize; i++) {
      const p = fwPool.list[i];
      if (!p.active) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 3.2 + Math.random() * 5.2;
        p.active = true;
        p.pos.copy(center);
        p.vel.set(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed + 1.1,
          Math.sin(phi) * Math.sin(theta) * speed,
        );
        p.color.set(pal[spawned % pal.length]);
        p.age = 0;
        p.life = 1.6 + Math.random() * 1.1;
        spawned++;
      }
    }
  };

  const spawnHearts = (x: number, y: number, z: number, count = 4) => {
    let s = 0;
    for (let i = 0; i < HEART_COUNT && s < count; i++) {
      const h = heartPool.list[i];
      if (!h.active) {
        h.active = true;
        h.pos.set(x + (Math.random() - 0.5) * 0.9, y + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.9);
        h.vel.set((Math.random() - 0.5) * 0.55, 0.9 + Math.random() * 0.8, (Math.random() - 0.5) * 0.55);
        h.age = 0;
        h.life = 2.0 + Math.random() * 1.2;
        s++;
      }
    }
  };

  // Watch manual firework button trigger count
  const lastFwTrigger = useRef(0);
  const autoFwTimer = useRef(0);
  const heartTimer = useRef(0);
  const fwTrigger = useGameStore((s) => s.fireworkTriggerCount);

  useEffect(() => {
    if (fwTrigger > lastFwTrigger.current) {
      lastFwTrigger.current = fwTrigger;
      // Launch a HUGE celebratory garden-wide volley across the whole sky!
      spawnFireworkBurst(new THREE.Vector3(-8.2, 8.6, -12.0));
      spawnFireworkBurst(new THREE.Vector3(8.2, 9.2, -12.5));
      setTimeout(() => spawnFireworkBurst(new THREE.Vector3(-3.6, 10.6, -13.8)), 160);
      setTimeout(() => spawnFireworkBurst(new THREE.Vector3(3.8, 10.2, -13.2)), 300);
      setTimeout(() => spawnFireworkBurst(new THREE.Vector3(0, 11.4, -14.8)), 460);
      setTimeout(() => spawnFireworkBurst(new THREE.Vector3(-11.0, 9.6, -9.0)), 620);
      setTimeout(() => spawnFireworkBurst(new THREE.Vector3(11.0, 9.8, -9.5)), 740);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fwTrigger]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const { phase, storyBeat, cakeBurstDone, activeAction, yearMorphed } = useGameStore.getState();
    const isFinale =
      phase === 'finale' ||
      (phase === 'countdown' && yearMorphed) ||
      (phase === 'story' && (cakeBurstDone || storyBeat === 'celebrate'));

    // 1. Floating Fireflies
    const ffAttr = fireflies.geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < fireflyCount; i++) {
      const ph = fireflies.phase[i];
      ffAttr.setXYZ(
        i,
        fireflies.base[i * 3] + Math.sin(t * 0.55 + ph) * 0.85,
        fireflies.base[i * 3 + 1] + Math.sin(t * 0.85 + ph * 1.7) * 0.42,
        fireflies.base[i * 3 + 2] + Math.cos(t * 0.48 + ph * 1.3) * 0.85,
      );
    }
    ffAttr.needsUpdate = true;

    // 2. Gently Falling Rose Petals (shower intensifies during finale!)
    const ptAttr = petals.geo.attributes.position as THREE.BufferAttribute;
    const petalMul = isFinale ? 2.1 : 1.0;
    for (let i = 0; i < petalCount; i++) {
      const ph = petals.phase[i];
      let x = ptAttr.getX(i) + Math.sin(t * 0.9 + ph) * 0.35 * dt;
      let y = ptAttr.getY(i) - petals.speed[i] * petalMul * dt;
      let z = ptAttr.getZ(i) + Math.cos(t * 0.7 + ph * 1.2) * 0.25 * dt;
      if (y < 0.05) {
        y = 11 + Math.random() * 5;
        x = (Math.random() - 0.5) * 32;
        z = (Math.random() - 0.5) * 32;
      }
      ptAttr.setXYZ(i, x, y, z);
    }
    ptAttr.needsUpdate = true;

    // 3. Romantic Hearts on Hug / Kiss / Propose / Accept / Admire / Finale
    if (
      activeAction === 'hug' ||
      activeAction === 'kiss' ||
      activeAction === 'propose' ||
      (phase === 'story' &&
        (storyBeat === 'admireBanner' ||
          storyBeat === 'propose' ||
          storyBeat === 'accept' ||
          storyBeat === 'hug' ||
          storyBeat === 'kiss' ||
          storyBeat === 'celebrate')) ||
      isFinale
    ) {
      heartTimer.current += dt;
      if (heartTimer.current > (isFinale ? 0.25 : 0.32)) {
        heartTimer.current = 0;
        spawnHearts(inputState.couplePos.x, inputState.couplePos.y + 1.45, inputState.couplePos.z, isFinale ? 3 : 2);
      }
    }
    const hAttr = heartPool.geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < HEART_COUNT; i++) {
      const h = heartPool.list[i];
      if (!h.active) continue;
      h.age += dt;
      if (h.age >= h.life) {
        h.active = false;
        hAttr.setXYZ(i, 0, -999, 0);
        continue;
      }
      h.pos.x += (h.vel.x + Math.sin(t * 3 + h.phase) * 0.35) * dt;
      h.pos.y += h.vel.y * dt;
      h.pos.z += h.vel.z * dt;
      hAttr.setXYZ(i, h.pos.x, h.pos.y, h.pos.z);
    }
    hAttr.needsUpdate = true;

    // 4. Finale continuous celebratory sky fireworks across the garden + twin central fountains
    if (isFinale) {
      autoFwTimer.current += dt;
      if (autoFwTimer.current > 0.52) {
        autoFwTimer.current = 0;
        spawnFireworkBurst();
      }
      // Twin fountain sparks flanking the central flowerbed!
      [-1, 1].forEach((side) => {
        for (let k = 0; k < 4; k++) {
          const idx = fountainPool.list.findIndex((fp) => !fp.active);
          if (idx === -1) break;
          const fp = fountainPool.list[idx];
          fp.active = true;
          fp.pos.set(side * (CENTRAL_FLOWERBED_RADIUS + 1.35), 0.16, -0.3);
          fp.vel.set(
            (Math.random() - 0.5) * 1.65 + side * 0.15,
            5.2 + Math.random() * 2.8,
            (Math.random() - 0.5) * 1.65,
          );
          fp.color.set(k % 2 === 0 ? '#FFE299' : '#FFAD7A');
          fp.age = 0;
          fp.life = 0.72 + Math.random() * 0.48;
        }
      });
    }

    // Update sky fireworks
    const fwP = fwPool.geo.attributes.position as THREE.BufferAttribute;
    const fwC = fwPool.geo.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < FW_COUNT; i++) {
      const p = fwPool.list[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        fwP.setXYZ(i, 0, -999, 0);
        continue;
      }
      p.vel.y -= 2.4 * dt; // gravity
      p.vel.multiplyScalar(Math.pow(0.45, dt)); // air drag
      p.pos.addScaledVector(p.vel, dt);
      const fade = 1 - p.age / p.life;
      fwP.setXYZ(i, p.pos.x, p.pos.y, p.pos.z);
      fwC.setXYZ(i, p.color.r * fade * 2.0, p.color.g * fade * 2.0, p.color.b * fade * 2.0);
    }
    fwP.needsUpdate = true;
    fwC.needsUpdate = true;

    // Update twin fountains
    const fnP = fountainPool.geo.attributes.position as THREE.BufferAttribute;
    const fnC = fountainPool.geo.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < FOUNTAIN_COUNT; i++) {
      const p = fountainPool.list[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        fnP.setXYZ(i, 0, -999, 0);
        continue;
      }
      p.vel.y -= 9.2 * dt;
      p.pos.addScaledVector(p.vel, dt);
      const fade = 1 - p.age / p.life;
      fnP.setXYZ(i, p.pos.x, p.pos.y, p.pos.z);
      fnC.setXYZ(i, p.color.r * fade * 2.4, p.color.g * fade * 2.4, p.color.b * fade * 2.4);
    }
    fnP.needsUpdate = true;
    fnC.needsUpdate = true;
  });

  return (
    <group>
      {/* Floating golden fireflies */}
      <points ref={fireflyRef} geometry={fireflies.geo} frustumCulled={false}>
        <pointsMaterial
          map={glowTex}
          color="#FFE394"
          size={0.32}
          transparent
          opacity={0.92}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Slowly falling rose petals */}
      <points ref={petalRef} geometry={petals.geo} frustumCulled={false}>
        <pointsMaterial
          map={petalTex}
          color="#FFD1E0"
          size={0.28}
          transparent
          opacity={0.86}
          depthWrite={false}
        />
      </points>

      {/* Floating hearts during romantic interactions & finale */}
      <points ref={heartRef} geometry={heartPool.geo} frustumCulled={false}>
        <pointsMaterial
          map={heartTex}
          size={0.56}
          transparent
          opacity={0.95}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Sky fireworks */}
      <points ref={fwRef} geometry={fwPool.geo} frustumCulled={false}>
        <pointsMaterial
          map={glowTex}
          size={0.85}
          vertexColors
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>

      {/* Twin central plaza fountain fireworks */}
      <points ref={fountainRef} geometry={fountainPool.geo} frustumCulled={false}>
        <pointsMaterial
          map={glowTex}
          size={0.5}
          vertexColors
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
    </group>
  );
}
