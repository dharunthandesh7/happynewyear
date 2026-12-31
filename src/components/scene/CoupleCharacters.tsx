import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  BANNER_ADMIRE_POS,
  BANNER_POS,
  BENCH_POS,
  BENCH_ROT_Y,
  COUNTDOWN_STAND_POS,
  MEMORY_SPOTS,
  TABLE_COUPLE_POS,
  getGroundHeight,
  resolveGardenCollision,
} from '../../utils/gardenLayout';
import { inputState, useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../../audio/SoundEngine';

interface CharacterRefs {
  root: THREE.Group | null;
  hips: THREE.Group | null;
  torso: THREE.Group | null;
  head: THREE.Group | null;
  leftArm: THREE.Group | null;
  rightArm: THREE.Group | null;
  leftForearm: THREE.Group | null;
  rightForearm: THREE.Group | null;
  leftLeg: THREE.Group | null;
  rightLeg: THREE.Group | null;
  leftKnee: THREE.Group | null;
  rightKnee: THREE.Group | null;
  leftEye: THREE.Mesh | null;
  rightEye: THREE.Mesh | null;
  ringBox?: THREE.Group | null;
  ringLid?: THREE.Mesh | null;
  tearLeft?: THREE.Mesh | null;
  tearRight?: THREE.Mesh | null;
}

function makeEmptyRig(): CharacterRefs {
  return {
    root: null,
    hips: null,
    torso: null,
    head: null,
    leftArm: null,
    rightArm: null,
    leftForearm: null,
    rightForearm: null,
    leftLeg: null,
    rightLeg: null,
    leftKnee: null,
    rightKnee: null,
    leftEye: null,
    rightEye: null,
    ringBox: null,
    ringLid: null,
  };
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * Math.min(1, t);
}

function damp(a: number, b: number, speed: number, dt: number): number {
  return THREE.MathUtils.lerp(a, b, 1 - Math.exp(-speed * dt));
}

function resetLimbTargets(rig: CharacterRefs, dt: number, s = 8) {
  if (!rig.hips || !rig.torso || !rig.head || !rig.leftArm || !rig.rightArm || !rig.leftForearm || !rig.rightForearm || !rig.leftLeg || !rig.rightLeg || !rig.leftKnee || !rig.rightKnee) return;
  rig.hips.position.y = damp(rig.hips.position.y, 0.56, s, dt);
  rig.hips.rotation.x = damp(rig.hips.rotation.x, 0, s, dt);
  rig.hips.rotation.z = damp(rig.hips.rotation.z, 0, s, dt);
  rig.torso.rotation.x = damp(rig.torso.rotation.x, 0, s, dt);
  rig.torso.rotation.y = damp(rig.torso.rotation.y, 0, s, dt);
  rig.torso.rotation.z = damp(rig.torso.rotation.z, 0, s, dt);
  rig.head.rotation.x = damp(rig.head.rotation.x, 0, s, dt);
  rig.head.rotation.y = damp(rig.head.rotation.y, 0, s, dt);
  rig.head.rotation.z = damp(rig.head.rotation.z, 0, s, dt);
  rig.leftArm.rotation.x = damp(rig.leftArm.rotation.x, 0, s, dt);
  rig.leftArm.rotation.z = damp(rig.leftArm.rotation.z, 0.14, s, dt);
  rig.rightArm.rotation.x = damp(rig.rightArm.rotation.x, 0, s, dt);
  rig.rightArm.rotation.z = damp(rig.rightArm.rotation.z, -0.14, s, dt);
  rig.leftForearm.rotation.x = damp(rig.leftForearm.rotation.x, -0.18, s, dt);
  rig.rightForearm.rotation.x = damp(rig.rightForearm.rotation.x, -0.18, s, dt);
  rig.leftLeg.rotation.x = damp(rig.leftLeg.rotation.x, 0, s, dt);
  rig.rightLeg.rotation.x = damp(rig.rightLeg.rotation.x, 0, s, dt);
  rig.leftKnee.rotation.x = damp(rig.leftKnee.rotation.x, 0, s, dt);
  rig.rightKnee.rotation.x = damp(rig.rightKnee.rotation.x, 0, s, dt);
}

/**
 * Adorable stylized adult-chibi BOY & GIRL characters with full articulated rigs,
 * expressive blinking eyes, layered sculpted hair, outfits matching specification,
 * hand-holding companionship, intelligent follow, collision, and all 7 coordinated animations.
 */
export function CoupleCharacters() {
  const boyRef = useRef<CharacterRefs>(makeEmptyRig());
  const girlRef = useRef<CharacterRefs>(makeEmptyRig());

  // Persistent animation state inside refs (zero React re-renders per frame!)
  const stateRef = useRef({
    velX: 0,
    velZ: 0,
    walkCycle: 0,
    actionTimer: 0,
    lastActionId: 0,
    lastStoryBeat: 'idle' as string,
    storyTimer: 0,
    blinkTimerBoy: 2.2,
    blinkTimerGirl: 3.1,
    boyPos: new THREE.Vector3(0.34, 0, 16.4),
    girlPos: new THREE.Vector3(-0.34, 0, 16.4),
    boyYaw: Math.PI,
    girlYaw: Math.PI,
    girlSpinAngle: 0,
  });

  // Shared materials for smooth chibi skin shading & clothing warmth
  const mats = useMemo(() => {
    return {
      skin: new THREE.MeshStandardMaterial({ color: '#FAD5C0', roughness: 0.62, metalness: 0.02 }),
      blush: new THREE.MeshStandardMaterial({ color: '#F597A5', roughness: 0.85, transparent: true, opacity: 0.55 }),
      eyeDark: new THREE.MeshStandardMaterial({ color: '#24181E', roughness: 0.2, metalness: 0.1 }),
      eyeWhite: new THREE.MeshBasicMaterial({ color: '#FFFFFF' }),
      boyHair: new THREE.MeshStandardMaterial({ color: '#3B251B', roughness: 0.72 }),
      girlHair: new THREE.MeshStandardMaterial({ color: '#4A2B1F', roughness: 0.65 }),
      boyJacket: new THREE.MeshStandardMaterial({ color: '#2B5B9E', roughness: 0.68 }),
      boyCollar: new THREE.MeshStandardMaterial({ color: '#E8EFF8', roughness: 0.75 }),
      boyPants: new THREE.MeshStandardMaterial({ color: '#1A2440', roughness: 0.78 }),
      boyShoes: new THREE.MeshStandardMaterial({ color: '#613B24', roughness: 0.55 }),
      girlDress: new THREE.MeshStandardMaterial({ color: '#C92848', roughness: 0.56 }),
      girlWhite: new THREE.MeshStandardMaterial({ color: '#FFF7F2', roughness: 0.62 }),
      girlShoes: new THREE.MeshStandardMaterial({ color: '#B0203E', roughness: 0.45 }),
      gold: new THREE.MeshStandardMaterial({ color: '#FFD77A', metalness: 0.85, roughness: 0.2, emissive: '#FFBE4F', emissiveIntensity: 0.4 }),
      ringBoxMat: new THREE.MeshStandardMaterial({ color: '#4C1124', roughness: 0.48 }),
      tearMat: new THREE.MeshBasicMaterial({ color: '#7AD0FF', transparent: true, opacity: 0.92 }),
    };
  }, []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const storyDt = Math.min(rawDelta, 0.28); // smooth real-time story pacing on every GPU
    const t = state.clock.elapsedTime;
    const store = useGameStore.getState();
    const { phase, storyBeat, activeAction, actionId, activeMemoryId, countdownValue } = store;
    const s = stateRef.current;

    // Reset story beat timer when transitioning between story chapters
    if (storyBeat !== s.lastStoryBeat) {
      s.lastStoryBeat = storyBeat;
      s.storyTimer = 0;
      if (storyBeat === 'walkToBanner') {
        inputState.couplePos.x = 0;
        inputState.couplePos.z = 16.4;
        inputState.couplePos.y = 0;
        inputState.coupleYaw = Math.PI;
        inputState.cakeCutValue = 0;
      }
      if (storyBeat === 'propose') {
        inputState.cakeCutValue = 0;
      }
    }

    // Reset action timer when a new action triggers
    if (actionId !== s.lastActionId) {
      s.lastActionId = actionId;
      s.actionTimer = 0;
      s.girlSpinAngle = 0;
    }

    const boy = boyRef.current;
    const girl = girlRef.current;
    if (!boy.root || !girl.root) return;

    // Determine movement / behavior mode
    const canMove = phase === 'explore' && activeAction === 'none';

    if (canMove) {
      // Gather keyboard + virtual joystick input
      let ix = inputState.joystickX;
      let iz = inputState.joystickY;
      if (inputState.keys.has('KeyW') || inputState.keys.has('ArrowUp')) iz -= 1;
      if (inputState.keys.has('KeyS') || inputState.keys.has('ArrowDown')) iz += 1;
      if (inputState.keys.has('KeyA') || inputState.keys.has('ArrowLeft')) ix -= 1;
      if (inputState.keys.has('KeyD') || inputState.keys.has('ArrowRight')) ix += 1;

      const inputLen = Math.hypot(ix, iz);
      if (inputLen > 1) {
        ix /= inputLen;
        iz /= inputLen;
      }

      const running =
        inputState.keys.has('ShiftLeft') ||
        inputState.keys.has('ShiftRight') ||
        inputState.isRunningTouch;
      const maxSpeed = running ? 6.2 : 3.65;

      // Convert input relative to camera forward on XZ plane
      const camDir = new THREE.Vector3();
      state.camera.getWorldDirection(camDir);
      camDir.y = 0;
      if (camDir.lengthSq() > 0.0001) camDir.normalize();
      const camRight = new THREE.Vector3().crossVectors(camDir, THREE.Object3D.DEFAULT_UP).normalize();

      const moveX = (camDir.x * -iz + camRight.x * ix) * maxSpeed;
      const moveZ = (camDir.z * -iz + camRight.z * ix) * maxSpeed;

      const accel = inputLen > 0.05 ? 9.5 : 10.5;
      s.velX = damp(s.velX, moveX, accel, dt);
      s.velZ = damp(s.velZ, moveZ, accel, dt);

      const speed = Math.hypot(s.velX, s.velZ);
      inputState.isMoving = speed > 0.15;
      inputState.isRunning = speed > 4.2;
      inputState.walkSpeed = speed;

      if (speed > 0.04) {
        const prevX = inputState.couplePos.x;
        const prevZ = inputState.couplePos.z;
        const rawNx = prevX + s.velX * dt;
        const rawNz = prevZ + s.velZ * dt;
        const [nx, nz] = resolveGardenCollision(rawNx, rawNz, prevX, prevZ);
        inputState.couplePos.x = nx;
        inputState.couplePos.z = nz;
        inputState.couplePos.y = getGroundHeight(nx, nz);

        const targetYaw = Math.atan2(s.velX, s.velZ);
        inputState.coupleYaw = lerpAngle(inputState.coupleYaw, targetYaw, dt * 10);
        soundEngine.playFootstep(running);
      }

      // Compute nearby interactable target (memory / bench / countdown)
      const cx = inputState.couplePos.x;
      const cz = inputState.couplePos.z;
      let nearest: { type: 'none' } | { type: 'memory'; id: number; month: string } | { type: 'bench' } | { type: 'countdown' } = {
        type: 'none',
      };
      let bestDist = 3.2;

      for (const m of MEMORY_SPOTS) {
        const d = Math.hypot(cx - m.position[0], cz - m.position[2]);
        if (d < bestDist) {
          bestDist = d;
          nearest = { type: 'memory', id: m.id, month: `Month ${m.id}` };
        }
      }

      const benchDist = Math.hypot(cx - BENCH_POS[0], cz - BENCH_POS[2]);
      if (benchDist < 3.1 && benchDist < bestDist + 0.3) {
        nearest = { type: 'bench' };
        bestDist = benchDist;
      }

      const cdDist = Math.hypot(cx - COUNTDOWN_STAND_POS[0], cz - COUNTDOWN_STAND_POS[2]);
      if (cdDist < 2.95) {
        nearest = { type: 'countdown' };
      }

      if (
        nearest.type !== store.nearbyTarget.type ||
        (nearest.type === 'memory' && store.nearbyTarget.type === 'memory' && nearest.id !== store.nearbyTarget.id)
      ) {
        store.setNearbyTarget(nearest);
      }
    } else {
      s.velX = damp(s.velX, 0, 12, dt);
      s.velZ = damp(s.velZ, 0, 12, dt);
      inputState.isMoving = false;
      inputState.walkSpeed = 0;
    }

    // Position targets for Boy & Girl
    const cy = getGroundHeight(inputState.couplePos.x, inputState.couplePos.z);
    const rightX = Math.cos(inputState.coupleYaw);
    const rightZ = -Math.sin(inputState.coupleYaw);
    const fwdX = Math.sin(inputState.coupleYaw);
    const fwdZ = Math.cos(inputState.coupleYaw);

    let boyTargetPos = new THREE.Vector3(
      inputState.couplePos.x - rightX * 0.31,
      cy,
      inputState.couplePos.z - rightZ * 0.31,
    );
    let girlTargetPos = new THREE.Vector3(
      inputState.couplePos.x + rightX * 0.31,
      cy,
      inputState.couplePos.z + rightZ * 0.31,
    );
    let boyTargetYaw = inputState.coupleYaw;
    let girlTargetYaw = inputState.coupleYaw;

    // Special Phase Poses (consistent with explore right-vector so ZERO crossing/swapping!)
    let storyOverrideAction: string = 'none';
    if (phase === 'intro' || phase === 'entering') {
      inputState.couplePos.x = 0;
      inputState.couplePos.z = 16.4;
      inputState.couplePos.y = 0;
      inputState.coupleYaw = Math.PI;
      boyTargetPos.set(0.34, 0, 16.4);
      girlTargetPos.set(-0.34, 0, 16.4);
      boyTargetYaw = Math.PI;
      girlTargetYaw = Math.PI;
    } else if (phase === 'story') {
      s.storyTimer += storyDt;
      inputState.storyBeatTimer = s.storyTimer;
      inputState.storyBeatId = storyBeat;

      const walkToward = (tx: number, tz: number, speed: number): boolean => {
        const dx = tx - inputState.couplePos.x;
        const dz = tz - inputState.couplePos.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 0.1) {
          inputState.isMoving = false;
          inputState.walkSpeed = 0;
          return true;
        }
        const step = Math.min(dist, speed * storyDt);
        inputState.couplePos.x += (dx / dist) * step;
        inputState.couplePos.z += (dz / dist) * step;
        inputState.couplePos.y = getGroundHeight(inputState.couplePos.x, inputState.couplePos.z);
        inputState.coupleYaw = lerpAngle(inputState.coupleYaw, Math.atan2(dx, dz), dt * 6);
        inputState.isMoving = true;
        inputState.walkSpeed = speed;
        soundEngine.playFootstep(false);
        return false;
      };

      const bRx = Math.cos(inputState.coupleYaw);
      const bRz = -Math.sin(inputState.coupleYaw);
      boyTargetPos.set(inputState.couplePos.x - bRx * 0.34, inputState.couplePos.y, inputState.couplePos.z - bRz * 0.34);
      girlTargetPos.set(inputState.couplePos.x + bRx * 0.34, inputState.couplePos.y, inputState.couplePos.z + bRz * 0.34);
      boyTargetYaw = inputState.coupleYaw;
      girlTargetYaw = inputState.coupleYaw;

      if (storyBeat === 'walkToBanner') {
        const arrived = walkToward(BANNER_ADMIRE_POS[0], BANNER_ADMIRE_POS[2], 1.65);
        if (arrived || s.storyTimer > 3.8) {
          inputState.isMoving = false;
          soundEngine.playChime(1.0);
          store.setStoryBeat('admireBanner');
        }
      } else if (storyBeat === 'admireBanner') {
        inputState.isMoving = false;
        const faceBannerYaw = Math.atan2(
          BANNER_POS[0] - inputState.couplePos.x,
          BANNER_POS[2] - inputState.couplePos.z,
        );
        inputState.coupleYaw = lerpAngle(inputState.coupleYaw, faceBannerYaw, dt * 4.5);
        boyTargetYaw = inputState.coupleYaw - 0.1;
        girlTargetYaw = inputState.coupleYaw + 0.1;
        storyOverrideAction = 'admire';
        if (s.storyTimer > 4.4) {
          store.setStoryBeat('walkToTable');
        }
      } else if (storyBeat === 'walkToTable') {
        const arrived = walkToward(TABLE_COUPLE_POS[0], TABLE_COUPLE_POS[2], 2.05);
        if (arrived || s.storyTimer > 5.8) {
          inputState.couplePos.x = TABLE_COUPLE_POS[0];
          inputState.couplePos.z = TABLE_COUPLE_POS[2];
          inputState.coupleYaw = Math.PI;
          inputState.isMoving = false;
          soundEngine.playChime(1.08);
          store.setStoryBeat('propose');
        }
      } else if (storyBeat === 'propose') {
        inputState.isMoving = false;
        inputState.couplePos.x = TABLE_COUPLE_POS[0];
        inputState.couplePos.z = TABLE_COUPLE_POS[2];
        inputState.coupleYaw = Math.PI;
        boyTargetPos.set(0.56, 0, TABLE_COUPLE_POS[2] + 0.05);
        girlTargetPos.set(-0.48, 0, TABLE_COUPLE_POS[2] + 0.05);
        boyTargetYaw = -Math.PI * 0.5;
        girlTargetYaw = Math.PI * 0.5;
        storyOverrideAction = 'propose';
        // Wait here patiently on one knee until Harini clicks Yes ♡ or No on the message bubble!
      } else if (storyBeat === 'rejected' || storyBeat === 'siteError') {
        inputState.isMoving = false;
        boyTargetPos.set(0.68, 0, TABLE_COUPLE_POS[2] + 0.14);
        girlTargetPos.set(-0.74, 0, TABLE_COUPLE_POS[2] + 0.02);
        boyTargetYaw = -Math.PI * 0.5;
        girlTargetYaw = Math.PI * 0.42;
        storyOverrideAction = 'rejected';
        if (storyBeat === 'rejected' && s.storyTimer > 4.2) {
          store.setStoryBeat('siteError');
        }
      } else if (storyBeat === 'accept') {
        inputState.isMoving = false;
        boyTargetPos.set(0.56, 0, TABLE_COUPLE_POS[2] + 0.05);
        girlTargetPos.set(-0.44, 0, TABLE_COUPLE_POS[2] + 0.05);
        boyTargetYaw = -Math.PI * 0.5;
        girlTargetYaw = Math.PI * 0.5;
        storyOverrideAction = 'accept';
        if (s.storyTimer > 2.8) {
          store.setStoryBeat('hug');
        }
      } else if (storyBeat === 'hug') {
        inputState.isMoving = false;
        boyTargetPos.set(0.25, 0, TABLE_COUPLE_POS[2] + 0.08);
        girlTargetPos.set(-0.25, 0, TABLE_COUPLE_POS[2] + 0.08);
        boyTargetYaw = -Math.PI * 0.5;
        girlTargetYaw = Math.PI * 0.5;
        storyOverrideAction = 'hug';
        if (s.storyTimer > 3.2) {
          store.setStoryBeat('kiss');
        }
      } else if (storyBeat === 'kiss') {
        inputState.isMoving = false;
        boyTargetPos.set(0.28, 0, TABLE_COUPLE_POS[2] + 0.08);
        girlTargetPos.set(-0.28, 0, TABLE_COUPLE_POS[2] + 0.08);
        boyTargetYaw = -Math.PI * 0.5;
        girlTargetYaw = Math.PI * 0.5;
        storyOverrideAction = 'kiss';
        if (s.storyTimer > 3.0) {
          store.setStoryBeat('cutCake');
        }
      } else if (storyBeat === 'cutCake') {
        inputState.isMoving = false;
        boyTargetPos.set(0.35, 0, 4.62);
        girlTargetPos.set(-0.35, 0, 4.62);
        boyTargetYaw = Math.PI + 0.18;
        girlTargetYaw = Math.PI - 0.18;
        storyOverrideAction = 'cutCake';
        // Smooth downward cut motion: 0 -> 1 over 1.6s
        const cutP = Math.min(1, s.storyTimer / 1.6);
        inputState.cakeCutValue = cutP;
        // Exact moment of the FIRST cut -> FIREWORKS ACROSS THE WHOLE GARDEN + 2026 -> 2027 MORPH!
        if (cutP >= 0.45 && !store.cakeBurstDone) {
          soundEngine.playCountdownTick(true);
          soundEngine.playFireworkBurst(1.25);
          store.triggerCakeBurst();
        }
        if (s.storyTimer > 3.6) {
          store.setShowForeverPrompt(true);
          store.setStoryBeat('celebrate');
        }
      } else if (storyBeat === 'celebrate') {
        inputState.isMoving = false;
        inputState.couplePos.x = 0;
        inputState.couplePos.z = 4.92;
        inputState.coupleYaw = Math.PI;
        inputState.cakeCutValue = 1;
        boyTargetPos.set(0.25, 0, 4.92);
        girlTargetPos.set(-0.25, 0, 4.92);
        boyTargetYaw = -Math.PI * 0.5;
        girlTargetYaw = Math.PI * 0.5;
        storyOverrideAction = 'hug';
      }
    } else if (phase === 'memory' && activeMemoryId) {
      const m = MEMORY_SPOTS.find((ms) => ms.id === activeMemoryId);
      if (m) {
        const fx = Math.sin(m.rotationY);
        const fz = Math.cos(m.rotationY);
        const rx = Math.cos(m.rotationY);
        const rz = -Math.sin(m.rotationY);
        const standX = m.position[0] + fx * 1.95;
        const standZ = m.position[2] + fz * 1.95;
        const faceYaw = m.rotationY + Math.PI;
        inputState.couplePos.x = standX;
        inputState.couplePos.z = standZ;
        inputState.couplePos.y = getGroundHeight(standX, standZ);
        inputState.coupleYaw = faceYaw;
        boyTargetPos.set(standX - rx * 0.38, inputState.couplePos.y, standZ - rz * 0.38);
        girlTargetPos.set(standX + rx * 0.38, inputState.couplePos.y, standZ + rz * 0.38);
        boyTargetYaw = faceYaw + 0.16;
        girlTargetYaw = faceYaw - 0.16;
      }
    } else if (phase === 'bench') {
      const rx = Math.cos(BENCH_ROT_Y);
      const rz = -Math.sin(BENCH_ROT_Y);
      const bx = BENCH_POS[0];
      const bz = BENCH_POS[2];
      const seatY = BENCH_POS[1] + 0.12;
      boyTargetPos.set(bx - rx * 0.27, seatY, bz - rz * 0.27);
      girlTargetPos.set(bx + rx * 0.25, seatY, bz + rz * 0.25);
      boyTargetYaw = BENCH_ROT_Y;
      girlTargetYaw = BENCH_ROT_Y - 0.08;
      inputState.couplePos.x = bx;
      inputState.couplePos.z = bz;
      inputState.couplePos.y = BENCH_POS[1];
    } else if (phase === 'countdown') {
      inputState.couplePos.x = COUNTDOWN_STAND_POS[0];
      inputState.couplePos.z = COUNTDOWN_STAND_POS[2];
      inputState.couplePos.y = 0;
      inputState.coupleYaw = Math.PI;
      if (countdownValue !== null && countdownValue > 0) {
        boyTargetPos.set(0.34, 0, COUNTDOWN_STAND_POS[2]);
        girlTargetPos.set(-0.34, 0, COUNTDOWN_STAND_POS[2]);
        boyTargetYaw = Math.PI;
        girlTargetYaw = Math.PI;
      } else {
        // Turn and hug at zero! (Clean cheek-to-cheek spacing, no head clipping)
        boyTargetPos.set(0.26, 0, COUNTDOWN_STAND_POS[2]);
        girlTargetPos.set(-0.26, 0, COUNTDOWN_STAND_POS[2]);
        boyTargetYaw = -Math.PI * 0.5;
        girlTargetYaw = Math.PI * 0.5;
      }
    } else if (phase === 'finale') {
      boyTargetPos.set(0.26, 0, COUNTDOWN_STAND_POS[2]);
      girlTargetPos.set(-0.26, 0, COUNTDOWN_STAND_POS[2]);
      boyTargetYaw = -Math.PI * 0.5;
      girlTargetYaw = Math.PI * 0.5;
    }

    // Coordinated Romantic Action Overrides
    let currentAction: string = activeAction;
    if (phase === 'story') {
      currentAction = storyOverrideAction;
    } else if ((phase === 'countdown' && countdownValue === 0) || phase === 'finale') {
      currentAction = 'hug';
    }

    if (currentAction !== 'none' && phase !== 'bench' && phase !== 'memory' && phase !== 'story') {
      s.actionTimer += dt;
      const cx = inputState.couplePos.x;
      const cz = inputState.couplePos.z;
      const rx = rightX;
      const rz = rightZ;

      if (currentAction === 'hug') {
        boyTargetPos.set(cx - rx * 0.25, cy, cz - rz * 0.25);
        girlTargetPos.set(cx + rx * 0.25, cy, cz + rz * 0.25);
        boyTargetYaw = inputState.coupleYaw + Math.PI * 0.5;
        girlTargetYaw = inputState.coupleYaw - Math.PI * 0.5;
        if (phase === 'explore' && s.actionTimer > 4.2) store.clearAction();
      } else if (currentAction === 'kiss') {
        boyTargetPos.set(cx - rx * 0.28, cy, cz - rz * 0.28);
        girlTargetPos.set(cx + rx * 0.28, cy, cz + rz * 0.28);
        boyTargetYaw = inputState.coupleYaw + Math.PI * 0.5;
        girlTargetYaw = inputState.coupleYaw - Math.PI * 0.5;
        if (s.actionTimer > 3.8) store.clearAction();
      } else if (currentAction === 'propose') {
        boyTargetPos.set(cx - rx * 0.44, cy, cz - rz * 0.44);
        girlTargetPos.set(cx + rx * 0.36, cy, cz + rz * 0.36);
        boyTargetYaw = inputState.coupleYaw + Math.PI * 0.5;
        girlTargetYaw = inputState.coupleYaw - Math.PI * 0.5;
        if (s.actionTimer > 5.8) store.clearAction();
      } else if (currentAction === 'dance') {
        const danceAng = s.actionTimer * 1.15;
        const rad = 0.27;
        boyTargetPos.set(cx + Math.cos(danceAng) * rad, cy, cz + Math.sin(danceAng) * rad);
        girlTargetPos.set(cx - Math.cos(danceAng) * rad, cy, cz - Math.sin(danceAng) * rad);
        boyTargetYaw = Math.atan2(-Math.cos(danceAng), -Math.sin(danceAng));
        girlTargetYaw = Math.atan2(Math.cos(danceAng), Math.sin(danceAng));
        if (s.actionTimer > 7.5) store.clearAction();
      } else if (currentAction === 'spin') {
        boyTargetPos.set(cx - rx * 0.28, cy, cz - rz * 0.28);
        girlTargetPos.set(cx + rx * 0.34, cy, cz + rz * 0.34);
        boyTargetYaw = inputState.coupleYaw + Math.PI * 0.5;
        s.girlSpinAngle += dt * 4.8;
        girlTargetYaw = inputState.coupleYaw - Math.PI * 0.5 + s.girlSpinAngle;
        if (s.actionTimer > 3.8) store.clearAction();
      } else if (currentAction === 'highFive') {
        boyTargetPos.set(cx - rx * 0.36, cy, cz - rz * 0.36);
        girlTargetPos.set(cx + rx * 0.36, cy, cz + rz * 0.36);
        boyTargetYaw = inputState.coupleYaw + Math.PI * 0.5;
        girlTargetYaw = inputState.coupleYaw - Math.PI * 0.5;
        if (s.actionTimer > 2.4) store.clearAction();
      } else if (currentAction === 'wave') {
        // Turn gently toward camera
        const toCamYaw = Math.atan2(state.camera.position.x - cx, state.camera.position.z - cz);
        boyTargetYaw = toCamYaw;
        girlTargetYaw = toCamYaw;
        boyTargetPos.set(cx - rx * 0.32 + fwdX * 0.01, cy, cz - rz * 0.32 + fwdZ * 0.01);
        girlTargetPos.set(cx + rx * 0.32, cy, cz + rz * 0.32);
        if (s.actionTimer > 3.4) store.clearAction();
      }
    }

    // Smooth root interpolation (prevents jitter or snapping)
    const followSpeed = currentAction === 'dance' ? 9.5 : 7.5;
    s.boyPos.lerp(boyTargetPos, 1 - Math.exp(-followSpeed * dt));
    s.girlPos.lerp(girlTargetPos, 1 - Math.exp(-followSpeed * dt));
    s.boyYaw = lerpAngle(s.boyYaw, boyTargetYaw, dt * (currentAction === 'spin' ? 14 : 9));
    s.girlYaw = currentAction === 'spin' ? girlTargetYaw : lerpAngle(s.girlYaw, girlTargetYaw, dt * 9);

    boy.root.position.copy(s.boyPos);
    boy.root.rotation.y = s.boyYaw;
    girl.root.position.copy(s.girlPos);
    girl.root.rotation.y = s.girlYaw;

    // Reset ring box visibility unless proposing / accepting
    if (boy.ringBox) {
      boy.ringBox.visible =
        (currentAction === 'propose' && (phase === 'story' ? s.storyTimer > 0.45 : s.actionTimer > 0.7)) ||
        currentAction === 'accept';
    }

    // Animated streaming blue teardrops when rejected!
    const crying = currentAction === 'rejected' && s.storyTimer > 0.55;
    if (boy.tearLeft && boy.tearRight) {
      boy.tearLeft.visible = crying;
      boy.tearRight.visible = crying;
      if (crying) {
        const dropA = (t * 2.2) % 1;
        const dropB = (t * 2.2 + 0.5) % 1;
        boy.tearLeft.position.set(-0.095, -0.02 - dropA * 0.14, 0.245);
        boy.tearLeft.scale.set(0.75, 1.35 * (1 - dropA * 0.3), 0.75);
        boy.tearRight.position.set(0.095, -0.02 - dropB * 0.14, 0.245);
        boy.tearRight.scale.set(0.75, 1.35 * (1 - dropB * 0.3), 0.75);
      }
    }

    // Start from gentle idle baseline
    resetLimbTargets(boy, dt, 10);
    resetLimbTargets(girl, dt, 10);

    // Subtle idle breathing
    const breathB = Math.sin(t * 2.1) * 0.014;
    const breathG = Math.sin(t * 2.1 + 0.8) * 0.014;

    if (phase === 'bench') {
      // Cozy seated pose on the wooden bench with girl leaning head on boy's shoulder!
      if (boy.hips && girl.hips && boy.leftLeg && boy.rightLeg && girl.leftLeg && girl.rightLeg && boy.leftKnee && boy.rightKnee && girl.leftKnee && girl.rightKnee && boy.rightArm && girl.leftArm && girl.head) {
        boy.hips.position.y = damp(boy.hips.position.y, 0.34, 8, dt);
        boy.leftLeg.rotation.x = damp(boy.leftLeg.rotation.x, -1.45, 8, dt);
        boy.rightLeg.rotation.x = damp(boy.rightLeg.rotation.x, -1.45, 8, dt);
        boy.leftKnee.rotation.x = damp(boy.leftKnee.rotation.x, 1.38, 8, dt);
        boy.rightKnee.rotation.x = damp(boy.rightKnee.rotation.x, 1.38, 8, dt);
        boy.rightArm.rotation.z = damp(boy.rightArm.rotation.z, -0.58, 6, dt);
        boy.rightArm.rotation.x = damp(boy.rightArm.rotation.x, -0.22, 6, dt);

        girl.hips.position.y = damp(girl.hips.position.y, 0.32, 8, dt);
        girl.leftLeg.rotation.x = damp(girl.leftLeg.rotation.x, -1.42, 8, dt);
        girl.rightLeg.rotation.x = damp(girl.rightLeg.rotation.x, -1.42, 8, dt);
        girl.leftKnee.rotation.x = damp(girl.leftKnee.rotation.x, 1.36, 8, dt);
        girl.rightKnee.rotation.x = damp(girl.rightKnee.rotation.x, 1.36, 8, dt);
        // Lean head gently onto boy's shoulder!
        girl.torso!.rotation.z = damp(girl.torso!.rotation.z, 0.16, 4, dt);
        girl.head.rotation.z = damp(girl.head.rotation.z, 0.24, 4, dt);
        girl.head.rotation.x = damp(girl.head.rotation.x, 0.08, 4, dt);
      }
    } else if (currentAction === 'hug') {
      // Warm embrace arms wrapped around each other
      boy.torso!.rotation.x = damp(boy.torso!.rotation.x, 0.14, 7, dt);
      boy.head!.rotation.z = damp(boy.head!.rotation.z, -0.14, 6, dt);
      boy.leftArm!.rotation.x = damp(boy.leftArm!.rotation.x, -1.2, 8, dt);
      boy.leftArm!.rotation.z = damp(boy.leftArm!.rotation.z, 0.52, 8, dt);
      boy.rightArm!.rotation.x = damp(boy.rightArm!.rotation.x, -1.2, 8, dt);
      boy.rightArm!.rotation.z = damp(boy.rightArm!.rotation.z, -0.52, 8, dt);
      boy.leftForearm!.rotation.x = damp(boy.leftForearm!.rotation.x, -0.85, 8, dt);
      boy.rightForearm!.rotation.x = damp(boy.rightForearm!.rotation.x, -0.85, 8, dt);

      girl.torso!.rotation.x = damp(girl.torso!.rotation.x, 0.16, 7, dt);
      girl.head!.rotation.z = damp(girl.head!.rotation.z, 0.18, 6, dt);
      girl.leftArm!.rotation.x = damp(girl.leftArm!.rotation.x, -1.28, 8, dt);
      girl.leftArm!.rotation.z = damp(girl.leftArm!.rotation.z, 0.5, 8, dt);
      girl.rightArm!.rotation.x = damp(girl.rightArm!.rotation.x, -1.28, 8, dt);
      girl.rightArm!.rotation.z = damp(girl.rightArm!.rotation.z, -0.5, 8, dt);
      girl.leftForearm!.rotation.x = damp(girl.leftForearm!.rotation.x, -0.82, 8, dt);
      girl.rightForearm!.rotation.x = damp(girl.rightForearm!.rotation.x, -0.82, 8, dt);
    } else if (currentAction === 'rejected') {
      // Dramatic heartbreak: Dharun clutches his chest, staggers, falls down to the ground & cries!
      const fallPhase = THREE.MathUtils.clamp((s.storyTimer - 0.75) / 1.15, 0, 1);
      const fallEase = fallPhase * fallPhase * (3 - 2 * fallPhase);
      const sob = s.storyTimer > 1.3 ? Math.sin(t * 14) * 0.035 : 0;

      // Boy drops to ground sideways clutching his heart
      boy.hips!.position.y = damp(boy.hips!.position.y, THREE.MathUtils.lerp(0.32, 0.16, fallEase), 8, dt);
      boy.hips!.rotation.z = damp(boy.hips!.rotation.z, -1.28 * fallEase, 7, dt);
      boy.hips!.rotation.x = damp(boy.hips!.rotation.x, 0.22 * fallEase, 7, dt);
      boy.torso!.rotation.x = damp(boy.torso!.rotation.x, 0.38 * fallEase + sob, 8, dt);
      boy.head!.rotation.x = damp(boy.head!.rotation.x, 0.24 * fallEase + sob * 1.4, 8, dt);

      // Right hand pressed tightly over his chest/heart!
      boy.rightArm!.rotation.x = damp(boy.rightArm!.rotation.x, -1.18, 9, dt);
      boy.rightArm!.rotation.z = damp(boy.rightArm!.rotation.z, -0.72, 9, dt);
      boy.rightForearm!.rotation.x = damp(boy.rightForearm!.rotation.x, -0.95, 9, dt);
      // Left arm reaches slightly down/out bracing fall
      boy.leftArm!.rotation.x = damp(boy.leftArm!.rotation.x, -0.45 * fallEase, 7, dt);
      boy.leftArm!.rotation.z = damp(boy.leftArm!.rotation.z, 0.65 * fallEase, 7, dt);
      boy.leftLeg!.rotation.x = damp(boy.leftLeg!.rotation.x, -0.95, 7, dt);
      boy.leftKnee!.rotation.x = damp(boy.leftKnee!.rotation.x, 1.3, 7, dt);
      boy.rightLeg!.rotation.x = damp(boy.rightLeg!.rotation.x, -0.5, 7, dt);
      boy.rightKnee!.rotation.x = damp(boy.rightKnee!.rotation.x, 1.1, 7, dt);

      // Girl steps slightly back with hands over her mouth looking stunned
      girl.torso!.rotation.x = damp(girl.torso!.rotation.x, -0.1, 6, dt);
      girl.leftArm!.rotation.x = damp(girl.leftArm!.rotation.x, -1.45, 7, dt);
      girl.leftArm!.rotation.z = damp(girl.leftArm!.rotation.z, 0.32, 7, dt);
      girl.rightArm!.rotation.x = damp(girl.rightArm!.rotation.x, -1.45, 7, dt);
      girl.rightArm!.rotation.z = damp(girl.rightArm!.rotation.z, -0.32, 7, dt);
      girl.head!.rotation.x = damp(girl.head!.rotation.x, 0.25, 6, dt);
    } else if (currentAction === 'admire') {
      // Gently admiring the glowing romantic garden banner together
      boy.hips!.position.y = 0.56 + breathB;
      girl.hips!.position.y = 0.56 + breathG;
      boy.head!.rotation.x = damp(boy.head!.rotation.x, -0.18, 4, dt);
      girl.head!.rotation.x = damp(girl.head!.rotation.x, -0.22, 4, dt);
      boy.head!.rotation.y = Math.sin(t * 0.7) * 0.08;
      girl.head!.rotation.y = Math.sin(t * 0.7 + 0.6) * 0.08;
      boy.rightArm!.rotation.x = damp(boy.rightArm!.rotation.x, -0.24, 6, dt);
      boy.rightArm!.rotation.z = damp(boy.rightArm!.rotation.z, 0.42, 6, dt);
      girl.leftArm!.rotation.x = damp(girl.leftArm!.rotation.x, -0.24, 6, dt);
      girl.leftArm!.rotation.z = damp(girl.leftArm!.rotation.z, -0.42, 6, dt);
    } else if (currentAction === 'accept') {
      // Boy beams up holding open ring box; Girl nods eagerly & claps joyfully!
      boy.hips!.position.y = damp(boy.hips!.position.y, 0.3, 6, dt);
      boy.leftLeg!.rotation.x = damp(boy.leftLeg!.rotation.x, -1.25, 6, dt);
      boy.leftKnee!.rotation.x = damp(boy.leftKnee!.rotation.x, 1.35, 6, dt);
      boy.rightLeg!.rotation.x = damp(boy.rightLeg!.rotation.x, 0.3, 6, dt);
      boy.rightKnee!.rotation.x = damp(boy.rightKnee!.rotation.x, 1.5, 6, dt);
      boy.head!.rotation.x = damp(boy.head!.rotation.x, -0.28, 6, dt);
      boy.rightArm!.rotation.x = damp(boy.rightArm!.rotation.x, -1.32, 7, dt);
      if (boy.ringLid) boy.ringLid.rotation.x = damp(boy.ringLid.rotation.x, -1.85, 8, dt);

      const bounce = Math.abs(Math.sin(t * 6.5)) * 0.075;
      girl.hips!.position.y = 0.56 + bounce;
      girl.head!.rotation.x = 0.14 + Math.sin(t * 7.5) * 0.16; // eager happy nodding!
      girl.leftArm!.rotation.x = damp(girl.leftArm!.rotation.x, -1.55, 8, dt);
      girl.rightArm!.rotation.x = damp(girl.rightArm!.rotation.x, -1.55, 8, dt);
      girl.leftArm!.rotation.z = damp(girl.leftArm!.rotation.z, 0.25, 8, dt);
      girl.rightArm!.rotation.z = damp(girl.rightArm!.rotation.z, -0.25, 8, dt);
    } else if (currentAction === 'cutCake') {
      // Both reach forward holding the golden cake knife together and lower smoothly to cut!
      const cutReach = THREE.MathUtils.lerp(-1.25, -0.82, Math.min(1, inputState.cakeCutValue));
      boy.torso!.rotation.x = damp(boy.torso!.rotation.x, 0.14, 6, dt);
      girl.torso!.rotation.x = damp(girl.torso!.rotation.x, 0.14, 6, dt);
      boy.rightArm!.rotation.x = damp(boy.rightArm!.rotation.x, cutReach, 10, dt);
      boy.rightArm!.rotation.z = damp(boy.rightArm!.rotation.z, 0.34, 8, dt);
      girl.leftArm!.rotation.x = damp(girl.leftArm!.rotation.x, cutReach, 10, dt);
      girl.leftArm!.rotation.z = damp(girl.leftArm!.rotation.z, -0.34, 8, dt);
      boy.head!.rotation.x = damp(boy.head!.rotation.x, 0.22, 6, dt);
      girl.head!.rotation.x = damp(girl.head!.rotation.x, 0.22, 6, dt);
    } else if (currentAction === 'kiss') {
      const kt = phase === 'story' ? s.storyTimer : s.actionTimer;
      const lean = Math.sin(Math.min(1, kt / 1.0) * Math.PI * 0.5);
      boy.torso!.rotation.x = damp(boy.torso!.rotation.x, 0.24 * lean, 7, dt);
      boy.head!.rotation.x = damp(boy.head!.rotation.x, 0.14 * lean, 7, dt);
      boy.head!.rotation.z = damp(boy.head!.rotation.z, -0.14 * lean, 7, dt);
      boy.rightArm!.rotation.x = damp(boy.rightArm!.rotation.x, -0.78 * lean, 7, dt);
      boy.leftArm!.rotation.x = damp(boy.leftArm!.rotation.x, -0.68 * lean, 7, dt);

      girl.torso!.rotation.x = damp(girl.torso!.rotation.x, 0.26 * lean, 7, dt);
      girl.head!.rotation.x = damp(girl.head!.rotation.x, -0.16 * lean, 7, dt);
      girl.head!.rotation.z = damp(girl.head!.rotation.z, 0.14 * lean, 7, dt);
      girl.leftArm!.rotation.x = damp(girl.leftArm!.rotation.x, -0.92 * lean, 7, dt);
      girl.rightArm!.rotation.x = damp(girl.rightArm!.rotation.x, -0.92 * lean, 7, dt);
      // Little romantic tiptoe bounce
      girl.hips!.position.y = damp(girl.hips!.position.y, 0.62, 6, dt);
    } else if (currentAction === 'propose') {
      // Boy kneels on one knee & opens glowing ring box
      boy.hips!.position.y = damp(boy.hips!.position.y, 0.3, 6, dt);
      boy.leftLeg!.rotation.x = damp(boy.leftLeg!.rotation.x, -1.25, 6, dt);
      boy.leftKnee!.rotation.x = damp(boy.leftKnee!.rotation.x, 1.35, 6, dt);
      boy.rightLeg!.rotation.x = damp(boy.rightLeg!.rotation.x, 0.3, 6, dt);
      boy.rightKnee!.rotation.x = damp(boy.rightKnee!.rotation.x, 1.5, 6, dt);
      boy.head!.rotation.x = damp(boy.head!.rotation.x, -0.26, 6, dt);
      boy.rightArm!.rotation.x = damp(boy.rightArm!.rotation.x, -1.32, 7, dt);
      boy.rightForearm!.rotation.x = damp(boy.rightForearm!.rotation.x, -0.25, 7, dt);
      if (boy.ringLid) {
        const pt = phase === 'story' ? s.storyTimer : s.actionTimer;
        boy.ringLid.rotation.x = damp(boy.ringLid.rotation.x, pt > 0.7 ? -1.85 : 0, 7, dt);
      }

      // Girl brings hands to cheeks joyfully & does cute bounce
      const pt = phase === 'story' ? s.storyTimer : s.actionTimer;
      const joy = Math.max(0, Math.sin(pt * 6.5)) * 0.05;
      girl.hips!.position.y = damp(girl.hips!.position.y, 0.56 + (pt > 0.9 ? joy : 0), 10, dt);
      girl.leftArm!.rotation.x = damp(girl.leftArm!.rotation.x, -1.65, 7, dt);
      girl.leftArm!.rotation.z = damp(girl.leftArm!.rotation.z, 0.25, 7, dt);
      girl.rightArm!.rotation.x = damp(girl.rightArm!.rotation.x, -1.65, 7, dt);
      girl.rightArm!.rotation.z = damp(girl.rightArm!.rotation.z, -0.25, 7, dt);
      girl.leftForearm!.rotation.x = damp(girl.leftForearm!.rotation.x, -1.1, 7, dt);
      girl.rightForearm!.rotation.x = damp(girl.rightForearm!.rotation.x, -1.1, 7, dt);
      girl.head!.rotation.x = damp(girl.head!.rotation.x, 0.22, 6, dt);
    } else if (currentAction === 'dance') {
      const sway = Math.sin(s.actionTimer * 2.3) * 0.14;
      boy.torso!.rotation.z = sway;
      girl.torso!.rotation.z = -sway;
      boy.hips!.position.y = 0.56 + Math.abs(Math.sin(s.actionTimer * 2.3)) * 0.04;
      girl.hips!.position.y = 0.56 + Math.abs(Math.sin(s.actionTimer * 2.3 + 0.4)) * 0.04;
      boy.leftArm!.rotation.x = -1.1;
      boy.rightArm!.rotation.x = -1.0;
      girl.leftArm!.rotation.x = -1.0;
      girl.rightArm!.rotation.x = -1.1;
    } else if (currentAction === 'spin') {
      // Boy lifts arm high, girl twirls gracefully underneath
      boy.rightArm!.rotation.x = damp(boy.rightArm!.rotation.x, -2.55, 9, dt);
      girl.leftArm!.rotation.x = damp(girl.leftArm!.rotation.x, -2.4, 9, dt);
      girl.rightArm!.rotation.z = damp(girl.rightArm!.rotation.z, -0.68, 9, dt);
      girl.hips!.position.y = 0.56 + Math.abs(Math.sin(s.actionTimer * 5.2)) * 0.05;
    } else if (currentAction === 'highFive') {
      const slap = Math.sin(Math.min(1, s.actionTimer / 0.9) * Math.PI);
      boy.rightArm!.rotation.x = damp(boy.rightArm!.rotation.x, -2.2 * slap - 0.3, 14, dt);
      boy.rightArm!.rotation.z = damp(boy.rightArm!.rotation.z, -0.25, 10, dt);
      girl.leftArm!.rotation.x = damp(girl.leftArm!.rotation.x, -2.2 * slap - 0.3, 14, dt);
      girl.leftArm!.rotation.z = damp(girl.leftArm!.rotation.z, 0.25, 10, dt);
      boy.hips!.position.y = 0.56 + Math.max(0, slap - 0.4) * 0.14;
      girl.hips!.position.y = 0.56 + Math.max(0, slap - 0.4) * 0.14;
    } else if (currentAction === 'wave') {
      const wv = Math.sin(t * 9.5) * 0.38;
      boy.rightArm!.rotation.x = damp(boy.rightArm!.rotation.x, -2.6, 10, dt);
      boy.rightArm!.rotation.z = -0.35 + wv;
      girl.rightArm!.rotation.x = damp(girl.rightArm!.rotation.x, -2.6, 10, dt);
      girl.rightArm!.rotation.z = -0.35 + wv;
      boy.head!.rotation.z = 0.08;
      girl.head!.rotation.z = -0.08;
    } else if (inputState.isMoving) {
      // Natural lively walk / run cycle with joined inner hands!
      const speedNorm = Math.min(1.5, inputState.walkSpeed / 3.6);
      s.walkCycle += dt * (7.2 * speedNorm);
      const swing = Math.sin(s.walkCycle) * 0.65 * Math.min(1, speedNorm);
      const bob = Math.abs(Math.cos(s.walkCycle)) * 0.055 * Math.min(1, speedNorm);

      boy.hips!.position.y = 0.56 + bob;
      boy.leftLeg!.rotation.x = swing;
      boy.rightLeg!.rotation.x = -swing;
      boy.leftKnee!.rotation.x = Math.max(0, -swing * 0.55);
      boy.rightKnee!.rotation.x = Math.max(0, swing * 0.55);
      boy.leftArm!.rotation.x = -swing * 0.72;
      // Boy's RIGHT hand holds Girl's LEFT hand forward gently (local +X reaches toward Girl)
      boy.rightArm!.rotation.x = damp(boy.rightArm!.rotation.x, -0.34, 10, dt);
      boy.rightArm!.rotation.z = damp(boy.rightArm!.rotation.z, 0.36, 10, dt);
      boy.torso!.rotation.x = 0.07 * speedNorm;

      girl.hips!.position.y = 0.56 + Math.abs(Math.cos(s.walkCycle + 0.35)) * 0.05 * Math.min(1, speedNorm);
      girl.leftLeg!.rotation.x = -swing * 0.94;
      girl.rightLeg!.rotation.x = swing * 0.94;
      girl.leftKnee!.rotation.x = Math.max(0, swing * 0.52);
      girl.rightKnee!.rotation.x = Math.max(0, -swing * 0.52);
      // Girl's LEFT hand reaches over to clasp Boy's RIGHT hand (local -X reaches toward Boy)
      girl.leftArm!.rotation.x = damp(girl.leftArm!.rotation.x, -0.34, 10, dt);
      girl.leftArm!.rotation.z = damp(girl.leftArm!.rotation.z, -0.36, 10, dt);
      girl.rightArm!.rotation.x = -swing * 0.72;
      girl.torso!.rotation.x = 0.06 * speedNorm;
    } else {
      // Gentle idle hand-holding + subtle breathing
      boy.hips!.position.y = 0.56 + breathB;
      girl.hips!.position.y = 0.56 + breathG;
      boy.rightArm!.rotation.x = damp(boy.rightArm!.rotation.x, -0.24, 6, dt);
      boy.rightArm!.rotation.z = damp(boy.rightArm!.rotation.z, 0.42, 6, dt);
      girl.leftArm!.rotation.x = damp(girl.leftArm!.rotation.x, -0.24, 6, dt);
      girl.leftArm!.rotation.z = damp(girl.leftArm!.rotation.z, -0.42, 6, dt);
      boy.head!.rotation.y = Math.sin(t * 0.55) * 0.08;
      girl.head!.rotation.y = Math.sin(t * 0.5 + 1.2) * 0.08;
    }

    // Natural expressive blinking (close eyes softly when crying/sad too!)
    const blink = (timer: 'blinkTimerBoy' | 'blinkTimerGirl', rig: CharacterRefs, offset: number) => {
      s[timer] -= dt;
      if (s[timer] <= -0.14) {
        s[timer] = 2.6 + Math.random() * 2.8 + offset * 0.1;
      }
      const closed =
        s[timer] < 0 ||
        currentAction === 'kiss' ||
        (currentAction === 'rejected' && rig === boy && s.storyTimer > 0.9) ||
        (phase === 'bench' && rig === girl);
      const sy = closed ? 0.12 : 1.0;
      if (rig.leftEye && rig.rightEye) {
        rig.leftEye.scale.y = damp(rig.leftEye.scale.y, sy, 28, dt);
        rig.rightEye.scale.y = damp(rig.rightEye.scale.y, sy, 28, dt);
      }
    };
    blink('blinkTimerBoy', boy, 0);
    blink('blinkTimerGirl', girl, 1);
  });

  return (
    <group>
      {/* BOY — slightly taller */}
      <group ref={(el) => (boyRef.current.root = el)} scale={1.03}>
        <group ref={(el) => (boyRef.current.hips = el)} position={[0, 0.56, 0]}>
          {/* Pelvis */}
          <mesh castShadow material={mats.boyPants}>
            <boxGeometry args={[0.29, 0.13, 0.2]} />
          </mesh>

          {/* Torso (Blue sweater/jacket) */}
          <group ref={(el) => (boyRef.current.torso = el)} position={[0, 0.06, 0]}>
            <mesh position={[0, 0.19, 0]} castShadow material={mats.boyJacket}>
              <capsuleGeometry args={[0.165, 0.18, 8, 16]} />
            </mesh>
            {/* White collar peek */}
            <mesh position={[0, 0.37, 0.02]} material={mats.boyCollar}>
              <cylinderGeometry args={[0.095, 0.11, 0.065, 14]} />
            </mesh>
            {/* Jacket zipper detail */}
            <mesh position={[0, 0.18, 0.155]} material={mats.boyCollar}>
              <boxGeometry args={[0.02, 0.31, 0.02]} />
            </mesh>

            {/* Head (oversized adorable chibi proportions) */}
            <group ref={(el) => (boyRef.current.head = el)} position={[0, 0.58, 0]}>
              <mesh castShadow material={mats.skin}>
                <sphereGeometry args={[0.255, 24, 24]} />
              </mesh>
              {/* Soft cheeks blush */}
              <mesh position={[-0.12, -0.05, 0.2]} scale={[1.2, 0.7, 0.4]} material={mats.blush}>
                <sphereGeometry args={[0.036, 10, 10]} />
              </mesh>
              <mesh position={[0.12, -0.05, 0.2]} scale={[1.2, 0.7, 0.4]} material={mats.blush}>
                <sphereGeometry args={[0.036, 10, 10]} />
              </mesh>
              {/* Cute rounded ears */}
              <mesh position={[-0.25, -0.01, 0]} material={mats.skin}>
                <sphereGeometry args={[0.048, 10, 10]} />
              </mesh>
              <mesh position={[0.25, -0.01, 0]} material={mats.skin}>
                <sphereGeometry args={[0.048, 10, 10]} />
              </mesh>
              {/* Expressive Eyes with bright specular highlights */}
              <mesh ref={(el) => (boyRef.current.leftEye = el)} position={[-0.088, 0.01, 0.228]} material={mats.eyeDark}>
                <sphereGeometry args={[0.036, 12, 12]} />
              </mesh>
              <mesh position={[-0.078, 0.022, 0.258]} material={mats.eyeWhite}>
                <sphereGeometry args={[0.012, 8, 8]} />
              </mesh>
              <mesh ref={(el) => (boyRef.current.rightEye = el)} position={[0.088, 0.01, 0.228]} material={mats.eyeDark}>
                <sphereGeometry args={[0.036, 12, 12]} />
              </mesh>
              <mesh position={[0.098, 0.022, 0.258]} material={mats.eyeWhite}>
                <sphereGeometry args={[0.012, 8, 8]} />
              </mesh>
              {/* Soft happy smile */}
              <mesh position={[0, -0.075, 0.232]} rotation={[0, 0, Math.PI]} material={mats.eyeDark}>
                <torusGeometry args={[0.036, 0.008, 6, 14, Math.PI]} />
              </mesh>
              {/* Animated sparkling blue teardrops (visible only if Harini says No!) */}
              <mesh ref={(el) => (boyRef.current.tearLeft = el)} position={[-0.095, -0.04, 0.245]} visible={false} material={mats.tearMat}>
                <sphereGeometry args={[0.022, 8, 8]} />
              </mesh>
              <mesh ref={(el) => (boyRef.current.tearRight = el)} position={[0.095, -0.04, 0.245]} visible={false} material={mats.tearMat}>
                <sphereGeometry args={[0.022, 8, 8]} />
              </mesh>
              {/* Layered stylized dark brown hair */}
              <mesh position={[0, 0.06, -0.02]} castShadow material={mats.boyHair}>
                <sphereGeometry args={[0.268, 22, 22, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
              </mesh>
              {/* Soft swept front bangs & neat rounded back hairstyle */}
              <mesh position={[-0.09, 0.14, 0.15]} rotation={[0.3, -0.35, -0.45]} material={mats.boyHair}>
                <capsuleGeometry args={[0.068, 0.12, 6, 10]} />
              </mesh>
              <mesh position={[0.06, 0.15, 0.16]} rotation={[0.35, 0.25, 0.42]} material={mats.boyHair}>
                <capsuleGeometry args={[0.07, 0.13, 6, 10]} />
              </mesh>
              <mesh position={[0, 0.18, -0.06]} scale={[1.05, 0.72, 1.05]} material={mats.boyHair}>
                <sphereGeometry args={[0.24, 16, 14]} />
              </mesh>
            </group>

            {/* Left Arm */}
            <group ref={(el) => (boyRef.current.leftArm = el)} position={[-0.21, 0.31, 0]}>
              <mesh position={[0, -0.1, 0]} castShadow material={mats.boyJacket}>
                <capsuleGeometry args={[0.058, 0.14, 6, 12]} />
              </mesh>
              <group ref={(el) => (boyRef.current.leftForearm = el)} position={[0, -0.2, 0]}>
                <mesh position={[0, -0.08, 0]} castShadow material={mats.boyJacket}>
                  <capsuleGeometry args={[0.05, 0.11, 6, 10]} />
                </mesh>
                <mesh position={[0, -0.16, 0]} material={mats.skin}>
                  <sphereGeometry args={[0.052, 10, 10]} />
                </mesh>
              </group>
            </group>

            {/* Right Arm + Proposal Ring Box! */}
            <group ref={(el) => (boyRef.current.rightArm = el)} position={[0.21, 0.31, 0]}>
              <mesh position={[0, -0.1, 0]} castShadow material={mats.boyJacket}>
                <capsuleGeometry args={[0.058, 0.14, 6, 12]} />
              </mesh>
              <group ref={(el) => (boyRef.current.rightForearm = el)} position={[0, -0.2, 0]}>
                <mesh position={[0, -0.08, 0]} castShadow material={mats.boyJacket}>
                  <capsuleGeometry args={[0.05, 0.11, 6, 10]} />
                </mesh>
                <mesh position={[0, -0.16, 0]} material={mats.skin}>
                  <sphereGeometry args={[0.052, 10, 10]} />
                </mesh>
                {/* Velvet Ring Box (visible during Propose) */}
                <group ref={(el) => (boyRef.current.ringBox = el)} position={[0, -0.21, 0.08]} visible={false}>
                  <mesh material={mats.ringBoxMat}>
                    <boxGeometry args={[0.11, 0.05, 0.11]} />
                  </mesh>
                  <mesh ref={(el) => (boyRef.current.ringLid = el)} position={[0, 0.032, -0.05]} material={mats.ringBoxMat}>
                    <boxGeometry args={[0.11, 0.032, 0.11]} />
                  </mesh>
                  {/* Golden sparkling ring */}
                  <mesh position={[0, 0.055, 0]} rotation={[0.4, 0, 0]} material={mats.gold}>
                    <torusGeometry args={[0.025, 0.007, 8, 16]} />
                  </mesh>
                  <mesh position={[0, 0.082, 0]}>
                    <octahedronGeometry args={[0.016, 0]} />
                    <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
                  </mesh>
                </group>
              </group>
            </group>
          </group>

          {/* Left Leg */}
          <group ref={(el) => (boyRef.current.leftLeg = el)} position={[-0.085, -0.04, 0]}>
            <mesh position={[0, -0.13, 0]} castShadow material={mats.boyPants}>
              <capsuleGeometry args={[0.064, 0.16, 6, 12]} />
            </mesh>
            <group ref={(el) => (boyRef.current.leftKnee = el)} position={[0, -0.26, 0]}>
              <mesh position={[0, -0.11, 0]} castShadow material={mats.boyPants}>
                <capsuleGeometry args={[0.058, 0.14, 6, 10]} />
              </mesh>
              <mesh position={[0, -0.22, 0.04]} scale={[1, 0.72, 1.38]} castShadow material={mats.boyShoes}>
                <sphereGeometry args={[0.068, 12, 12]} />
              </mesh>
            </group>
          </group>

          {/* Right Leg */}
          <group ref={(el) => (boyRef.current.rightLeg = el)} position={[0.085, -0.04, 0]}>
            <mesh position={[0, -0.13, 0]} castShadow material={mats.boyPants}>
              <capsuleGeometry args={[0.064, 0.16, 6, 12]} />
            </mesh>
            <group ref={(el) => (boyRef.current.rightKnee = el)} position={[0, -0.26, 0]}>
              <mesh position={[0, -0.11, 0]} castShadow material={mats.boyPants}>
                <capsuleGeometry args={[0.058, 0.14, 6, 10]} />
              </mesh>
              <mesh position={[0, -0.22, 0.04]} scale={[1, 0.72, 1.38]} castShadow material={mats.boyShoes}>
                <sphereGeometry args={[0.068, 12, 12]} />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* GIRL — slightly shorter, long brown hair, red ribbon, red dress with white trim */}
      <group ref={(el) => (girlRef.current.root = el)} scale={0.96}>
        <group ref={(el) => (girlRef.current.hips = el)} position={[0, 0.56, 0]}>
          {/* Flared romantic red dress skirt */}
          <mesh position={[0, -0.03, 0]} castShadow material={mats.girlDress}>
            <coneGeometry args={[0.28, 0.44, 22]} />
          </mesh>
          {/* Crisp white hem lace trim */}
          <mesh position={[0, -0.24, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.girlWhite}>
            <torusGeometry args={[0.272, 0.02, 8, 28]} />
          </mesh>

          {/* Torso (Red dress bodice with white waist ribbon & collar) */}
          <group ref={(el) => (girlRef.current.torso = el)} position={[0, 0.06, 0]}>
            <mesh position={[0, 0.18, 0]} castShadow material={mats.girlDress}>
              <capsuleGeometry args={[0.145, 0.17, 8, 16]} />
            </mesh>
            {/* White waist sash */}
            <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.girlWhite}>
              <torusGeometry args={[0.145, 0.02, 8, 20]} />
            </mesh>
            {/* Sweet white peter-pan collar */}
            <mesh position={[0, 0.34, 0.02]} rotation={[Math.PI / 2, 0, 0]} material={mats.girlWhite}>
              <torusGeometry args={[0.11, 0.024, 8, 20]} />
            </mesh>

            {/* Head */}
            <group ref={(el) => (girlRef.current.head = el)} position={[0, 0.56, 0]}>
              <mesh castShadow material={mats.skin}>
                <sphereGeometry args={[0.248, 24, 24]} />
              </mesh>
              {/* Soft cheeks blush */}
              <mesh position={[-0.115, -0.05, 0.195]} scale={[1.25, 0.7, 0.4]} material={mats.blush}>
                <sphereGeometry args={[0.038, 10, 10]} />
              </mesh>
              <mesh position={[0.115, -0.05, 0.195]} scale={[1.25, 0.7, 0.4]} material={mats.blush}>
                <sphereGeometry args={[0.038, 10, 10]} />
              </mesh>
              {/* Expressive Eyes with bright specular highlights */}
              <mesh ref={(el) => (girlRef.current.leftEye = el)} position={[-0.085, 0.01, 0.222]} material={mats.eyeDark}>
                <sphereGeometry args={[0.038, 12, 12]} />
              </mesh>
              <mesh position={[-0.074, 0.023, 0.255]} material={mats.eyeWhite}>
                <sphereGeometry args={[0.013, 8, 8]} />
              </mesh>
              <mesh ref={(el) => (girlRef.current.rightEye = el)} position={[0.085, 0.01, 0.222]} material={mats.eyeDark}>
                <sphereGeometry args={[0.038, 12, 12]} />
              </mesh>
              <mesh position={[0.096, 0.023, 0.255]} material={mats.eyeWhite}>
                <sphereGeometry args={[0.013, 8, 8]} />
              </mesh>
              {/* Warm sweet smile */}
              <mesh position={[0, -0.072, 0.228]} rotation={[0, 0, Math.PI]} material={mats.eyeDark}>
                <torusGeometry args={[0.034, 0.008, 6, 14, Math.PI]} />
              </mesh>

              {/* Long flowing brown hair crown + back locks */}
              <mesh position={[0, 0.06, -0.02]} castShadow material={mats.girlHair}>
                <sphereGeometry args={[0.264, 22, 22, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
              </mesh>
              <mesh position={[0, -0.14, -0.14]} scale={[1.08, 1.35, 0.62]} castShadow material={mats.girlHair}>
                <sphereGeometry args={[0.25, 18, 18]} />
              </mesh>
              {/* Side framing locks */}
              <mesh position={[-0.21, -0.08, 0.04]} rotation={[0.1, 0, 0.14]} material={mats.girlHair}>
                <capsuleGeometry args={[0.06, 0.24, 6, 10]} />
              </mesh>
              <mesh position={[0.21, -0.08, 0.04]} rotation={[0.1, 0, -0.14]} material={mats.girlHair}>
                <capsuleGeometry args={[0.06, 0.24, 6, 10]} />
              </mesh>
              {/* Soft front fringe */}
              <mesh position={[-0.08, 0.16, 0.165]} rotation={[0.26, -0.22, -0.28]} material={mats.girlHair}>
                <capsuleGeometry args={[0.065, 0.13, 6, 10]} />
              </mesh>
              <mesh position={[0.08, 0.16, 0.165]} rotation={[0.26, 0.22, 0.28]} material={mats.girlHair}>
                <capsuleGeometry args={[0.065, 0.13, 6, 10]} />
              </mesh>
              {/* Cute small red hair bow / accessory */}
              <group position={[0.15, 0.2, 0.08]} rotation={[0.1, 0.4, -0.45]}>
                <mesh position={[-0.042, 0, 0]} scale={[1.3, 0.85, 0.65]} material={mats.girlDress}>
                  <sphereGeometry args={[0.042, 10, 10]} />
                </mesh>
                <mesh position={[0.042, 0, 0]} scale={[1.3, 0.85, 0.65]} material={mats.girlDress}>
                  <sphereGeometry args={[0.042, 10, 10]} />
                </mesh>
                <mesh material={mats.girlWhite}>
                  <sphereGeometry args={[0.022, 8, 8]} />
                </mesh>
              </group>
            </group>

            {/* Left Arm */}
            <group ref={(el) => (girlRef.current.leftArm = el)} position={[-0.19, 0.29, 0]}>
              <mesh position={[0, -0.09, 0]} castShadow material={mats.girlDress}>
                <capsuleGeometry args={[0.052, 0.12, 6, 12]} />
              </mesh>
              <group ref={(el) => (girlRef.current.leftForearm = el)} position={[0, -0.18, 0]}>
                <mesh position={[0, -0.08, 0]} castShadow material={mats.skin}>
                  <capsuleGeometry args={[0.042, 0.11, 6, 10]} />
                </mesh>
                <mesh position={[0, -0.15, 0]} material={mats.skin}>
                  <sphereGeometry args={[0.045, 10, 10]} />
                </mesh>
              </group>
            </group>

            {/* Right Arm */}
            <group ref={(el) => (girlRef.current.rightArm = el)} position={[0.19, 0.29, 0]}>
              <mesh position={[0, -0.09, 0]} castShadow material={mats.girlDress}>
                <capsuleGeometry args={[0.052, 0.12, 6, 12]} />
              </mesh>
              <group ref={(el) => (girlRef.current.rightForearm = el)} position={[0, -0.18, 0]}>
                <mesh position={[0, -0.08, 0]} castShadow material={mats.skin}>
                  <capsuleGeometry args={[0.042, 0.11, 6, 10]} />
                </mesh>
                <mesh position={[0, -0.15, 0]} material={mats.skin}>
                  <sphereGeometry args={[0.045, 10, 10]} />
                </mesh>
              </group>
            </group>
          </group>

          {/* Left Leg */}
          <group ref={(el) => (girlRef.current.leftLeg = el)} position={[-0.075, -0.12, 0]}>
            <mesh position={[0, -0.1, 0]} castShadow material={mats.skin}>
              <capsuleGeometry args={[0.048, 0.12, 6, 10]} />
            </mesh>
            <group ref={(el) => (girlRef.current.leftKnee = el)} position={[0, -0.2, 0]}>
              <mesh position={[0, -0.09, 0]} castShadow material={mats.girlWhite}>
                <capsuleGeometry args={[0.045, 0.11, 6, 10]} />
              </mesh>
              <mesh position={[0, -0.19, 0.036]} scale={[1, 0.68, 1.32]} castShadow material={mats.girlShoes}>
                <sphereGeometry args={[0.06, 12, 12]} />
              </mesh>
            </group>
          </group>

          {/* Right Leg */}
          <group ref={(el) => (girlRef.current.rightLeg = el)} position={[0.075, -0.12, 0]}>
            <mesh position={[0, -0.1, 0]} castShadow material={mats.skin}>
              <capsuleGeometry args={[0.048, 0.12, 6, 10]} />
            </mesh>
            <group ref={(el) => (girlRef.current.rightKnee = el)} position={[0, -0.2, 0]}>
              <mesh position={[0, -0.09, 0]} castShadow material={mats.girlWhite}>
                <capsuleGeometry args={[0.045, 0.11, 6, 10]} />
              </mesh>
              <mesh position={[0, -0.19, 0.036]} scale={[1, 0.68, 1.32]} castShadow material={mats.girlShoes}>
                <sphereGeometry args={[0.06, 12, 12]} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
