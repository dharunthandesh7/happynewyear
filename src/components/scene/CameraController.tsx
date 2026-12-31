import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BANNER_POS,
  BENCH_POS,
  BENCH_ROT_Y,
  CAKE_TABLE_POS,
  COUNTDOWN_STAND_POS,
  GARDEN_RADIUS,
  MEMORY_SPOTS,
  TABLE_COUPLE_POS,
  YEAR_SCULPTURE_POS,
} from '../../utils/gardenLayout';
import { inputState, useGameStore } from '../../store/useGameStore';

/**
 * Smooth cinematic third-person camera rig supporting:
 * - Intro panoramic drift over the garden
 * - Opening cinematic dolly gliding through the hero rose arch into gameplay
 * - Third-person trailing camera with drag orbit, wheel zoom & pinch zoom
 * - Gentle obstacle avoidance (stays inside perimeter & above ground)
 * - Memory frame close-up framing
 * - Special bench front-facing vista framing couple + pond + lamps + giant 2026!
 * - Dance slow romantic orbit
 * - Countdown framed rear-view centering giant 2026/2027 & finale celebratory orbit!
 */
export function CameraController() {
  const { camera, gl } = useThree();
  const orbitRef = useRef({
    yaw: Math.PI, // looking from +Z toward -Z
    pitch: 0.34,
    distance: 6.4,
    currentPos: new THREE.Vector3(0, 3.6, 26.8),
    currentLook: new THREE.Vector3(0, 1.8, 8),
    enteringTime: 0,
    isDragging: false,
    lastX: 0,
    lastY: 0,
    pinchDist: 0,
  });

  // Mouse drag, wheel zoom, touch swipe & pinch handlers attached to canvas
  useEffect(() => {
    const dom = gl.domElement;
    const o = orbitRef.current;

    const onPointerDown = (e: PointerEvent) => {
      o.isDragging = true;
      o.lastX = e.clientX;
      o.lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!o.isDragging) return;
      const dx = e.clientX - o.lastX;
      const dy = e.clientY - o.lastY;
      o.lastX = e.clientX;
      o.lastY = e.clientY;
      o.yaw -= dx * 0.0055;
      o.pitch = THREE.MathUtils.clamp(o.pitch + dy * 0.0042, 0.14, 0.92);
    };
    const onPointerUp = () => {
      o.isDragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      o.distance = THREE.MathUtils.clamp(o.distance + e.deltaY * 0.0045, 3.6, 12.2);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        o.pinchDist = Math.hypot(dx, dy);
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && o.pinchDist > 0) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const d = Math.hypot(dx, dy);
        o.distance = THREE.MathUtils.clamp(o.distance - (d - o.pinchDist) * 0.015, 3.6, 12.2);
        o.pinchDist = d;
      }
    };
    const onTouchEnd = () => {
      o.pinchDist = 0;
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });
    dom.addEventListener('touchend', onTouchEnd);

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
    };
  }, [gl]);

  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const store = useGameStore.getState();
    const { phase, activeAction, activeMemoryId, countdownValue } = store;
    const o = orbitRef.current;

    // Responsive portrait FOV + framing pull-back so banner, couple, cake & 2026/2027 fit cleanly on phones!
    const aspect = state.size.width / Math.max(1, state.size.height);
    const isPortrait = aspect < 0.92;
    const pScale = isPortrait ? THREE.MathUtils.clamp((0.92 / aspect) * 0.78, 1.08, 1.52) : 1.0;
    const desiredFov = isPortrait ? THREE.MathUtils.clamp(46 + (1 - aspect) * 24, 52, 62) : 46;
    if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - desiredFov) > 0.25) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov, 1 - Math.exp(-6 * dt));
      camera.updateProjectionMatrix();
    }

    let lerpSpeed = 4.6;

    if (phase === 'intro') {
      // Majestic slow breathing shot gazing through the glowing entrance arch toward 2026
      targetPos.current.set(Math.sin(t * 0.18) * (isPortrait ? 0.6 : 1.4), 3.05 + Math.sin(t * 0.25) * 0.18, 26.8 + (pScale - 1) * 2.2);
      targetLook.current.set(0, 2.25, 0);
      lerpSpeed = 2.8;
      o.enteringTime = 0;
    } else if (phase === 'entering') {
      // Cinematic opening dolly gliding forward right through the rose-covered hero arch!
      o.enteringTime += Math.min(rawDelta, 0.2);
      const p = Math.min(1, o.enteringTime / 2.0);
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

      targetPos.current.lerpVectors(
        new THREE.Vector3(0, 2.8, 25.8),
        new THREE.Vector3(0, 2.55, 20.6 + (pScale - 1) * 2.0),
        ease,
      );
      targetPos.current.y += Math.sin(p * Math.PI) * 0.18;
      targetLook.current.lerpVectors(
        new THREE.Vector3(0, 2.35, 6.0),
        new THREE.Vector3(0, 1.4, 12.0),
        ease,
      );
      lerpSpeed = 6.5;

      if (p >= 1) {
        // Launch the full autonomous romantic love story right away!
        store.setPhase('story');
        store.setStoryBeat('walkToBanner');
      }
    } else if (phase === 'story') {
      const beat = store.storyBeat;
      const cx = inputState.couplePos.x;
      const cy = inputState.couplePos.y;
      const cz = inputState.couplePos.z;

      if (beat === 'walkToBanner') {
        targetPos.current.set(cx - 0.45, cy + 2.35 + (pScale - 1) * 0.4, cz + 4.9 * pScale);
        targetLook.current.set(cx + 0.45, cy + 1.45, cz - 3.6);
        lerpSpeed = 3.6;
      } else if (beat === 'admireBanner') {
        // Warm 3/4 view framing BOTH the admiring couple AND the glowing floral banner cleanly on desktop & mobile!
        targetPos.current.set(isPortrait ? -1.45 : -2.35, 1.88 + (pScale - 1) * 0.5, 15.85 + (pScale - 1) * 3.2);
        targetLook.current.set(BANNER_POS[0] * (isPortrait ? 0.42 : 0.58), 1.32, BANNER_POS[2] + 0.1);
        lerpSpeed = 2.8;
      } else if (beat === 'walkToTable') {
        targetPos.current.set(cx - 0.25, cy + 2.38 + (pScale - 1) * 0.45, cz + 5.1 * pScale);
        targetLook.current.set(0, 1.95, 2.5);
        lerpSpeed = 3.4;
      } else if (beat === 'propose' || beat === 'accept') {
        // Iconic romantic side-front framing: kneeling Boy + ring box + joyful Girl + 2026 Cake Table + floral 2026!
        targetPos.current.set(isPortrait ? 0.15 : 0.35, 1.65 + (pScale - 1) * 0.3, TABLE_COUPLE_POS[2] + 4.05 * pScale);
        targetLook.current.set(0, isPortrait ? 1.75 : 1.5, CAKE_TABLE_POS[2] - 1.2);
        lerpSpeed = 3.0;
      } else if (beat === 'rejected' || beat === 'siteError') {
        // Dramatic sad close-up gazing tenderly down at Dharun fallen clutching his chest in tears
        targetPos.current.set(1.05, 1.25 + (pScale - 1) * 0.35, TABLE_COUPLE_POS[2] + 2.55 * pScale);
        targetLook.current.set(0.45, 0.42, TABLE_COUPLE_POS[2] + 0.08);
        lerpSpeed = 2.6;
      } else if (beat === 'hug' || beat === 'kiss') {
        targetPos.current.set(0.12, 1.52 + (pScale - 1) * 0.25, TABLE_COUPLE_POS[2] + 3.35 * pScale);
        targetLook.current.set(0, 1.25, TABLE_COUPLE_POS[2] - 0.4);
        lerpSpeed = 3.2;
      } else if (beat === 'cutCake') {
        // Center hero shot right behind the couple framing the knife slicing the cake AND 2026 -> 2027 directly above!
        targetPos.current.set(0, 1.95 + (pScale - 1) * 0.45, 7.65 + (pScale - 1) * 3.4);
        targetLook.current.set(0, 1.85, -1.8);
        lerpSpeed = 3.6;
      } else {
        // celebrate: Sweep gently higher & further back so couple, 2027 cake, giant 2027 & fireworks sit cleanly ABOVE the WhatsApp card!
        const ang = Math.sin(t * 0.24) * (isPortrait ? 0.16 : 0.32);
        targetPos.current.set(Math.sin(ang) * 4.8, 3.05 + (pScale - 1) * 0.5, 11.4 + (pScale - 1) * 3.6 + Math.cos(ang) * 0.8);
        targetLook.current.set(0, isPortrait ? 0.72 : 0.95, -0.8);
        lerpSpeed = 2.0;
      }
    } else if (phase === 'memory' && activeMemoryId) {
      // Frame the gorgeous memory photo cleanly with the couple standing gently in front
      const m = MEMORY_SPOTS.find((ms) => ms.id === activeMemoryId);
      if (m) {
        const fx = Math.sin(m.rotationY);
        const fz = Math.cos(m.rotationY);
        targetPos.current.set(
          m.position[0] + fx * 3.75,
          1.72,
          m.position[2] + fz * 3.75,
        );
        targetLook.current.set(m.position[0], 1.48, m.position[2]);
        lerpSpeed = 3.8;
      }
    } else if (phase === 'bench') {
      // Cinematic front-facing shot showing seated couple, wooden deck, lamps, pond & giant 2026 behind!
      const fx = Math.sin(BENCH_ROT_Y);
      const fz = Math.cos(BENCH_ROT_Y);
      const rx = Math.cos(BENCH_ROT_Y);
      const rz = -Math.sin(BENCH_ROT_Y);
      targetPos.current.set(
        BENCH_POS[0] + fx * 4.55 + rx * 0.35,
        1.78,
        BENCH_POS[2] + fz * 4.55 + rz * 0.35,
      );
      targetLook.current.set(
        BENCH_POS[0] - fx * 0.8,
        1.42,
        BENCH_POS[2] - fz * 0.8,
      );
      lerpSpeed = 3.2;
    } else if (phase === 'countdown') {
      if (countdownValue !== null && countdownValue > 0) {
        // Classic romantic cinema framing behind couple holding hands, centering giant 2026!
        targetPos.current.set(0, 2.32, COUNTDOWN_STAND_POS[2] + 5.8);
        targetLook.current.set(0, 2.95, YEAR_SCULPTURE_POS[2]);
        lerpSpeed = 3.0;
      } else {
        // Dramatic reveal right as 2026 explodes into 2027 & fireworks fill the sky!
        targetPos.current.set(Math.sin(t * 0.35) * 1.6, 2.55, COUNTDOWN_STAND_POS[2] + 7.2);
        targetLook.current.set(0, 3.3, YEAR_SCULPTURE_POS[2] + 2.0);
        lerpSpeed = 2.4;
      }
    } else if (phase === 'finale') {
      // Slow sweeping romantic orbit celebrating their hug under the glowing 2027 & fireworks
      const ang = t * 0.22;
      const r = 6.2;
      targetPos.current.set(
        COUNTDOWN_STAND_POS[0] + Math.sin(ang) * r * 0.55,
        2.45 + Math.sin(t * 0.3) * 0.3,
        COUNTDOWN_STAND_POS[2] + Math.cos(ang * 0.4) * 5.6 + 1.8,
      );
      targetLook.current.set(0, 2.85, -3.5);
      lerpSpeed = 2.2;
    } else {
      // Normal Third-Person Explore Mode (couple framed gracefully in lower center!)
      let camYaw = o.yaw;
      if (activeAction === 'dance') {
        camYaw = t * 0.45;
      }
      const dist = (activeAction === 'hug' || activeAction === 'kiss' || activeAction === 'propose' ? 4.3 : o.distance) * pScale;
      const horiz = Math.cos(o.pitch) * dist;
      const vert = Math.sin(o.pitch) * dist + 0.85;

      const cx = inputState.couplePos.x;
      const cy = inputState.couplePos.y;
      const cz = inputState.couplePos.z;

      let px = cx - Math.sin(camYaw) * horiz;
      let pz = cz - Math.cos(camYaw) * horiz;
      let py = cy + vert;

      // Keep camera smoothly inside perimeter & above ground so no clipping
      const pr = Math.hypot(px, pz);
      if (pr > GARDEN_RADIUS - 2.6) {
        const s = (GARDEN_RADIUS - 2.6) / pr;
        px *= s;
        pz *= s;
      }
      py = Math.max(cy + 1.05, py);

      targetPos.current.set(px, py, pz);
      // Look slightly higher than couple feet so they rest charmingly in lower center, showcasing garden & 2026!
      targetLook.current.set(cx, cy + 1.38, cz);
      lerpSpeed = 6.2;
    }

    o.currentPos.lerp(targetPos.current, 1 - Math.exp(-lerpSpeed * dt));
    o.currentLook.lerp(targetLook.current, 1 - Math.exp(-(lerpSpeed + 0.8) * dt));

    camera.position.copy(o.currentPos);
    camera.lookAt(o.currentLook);
  });

  return null;
}
