import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  BENCH_POS,
  CENTRAL_FLOWERBED_RADIUS,
  CENTRAL_PLAZA_RADIUS,
  GARDEN_RADIUS,
  MEMORY_SPOTS,
  YEAR_SCULPTURE_POS,
  isInsidePond,
  isOnWalkableArea,
} from '../../utils/gardenLayout';

interface Props {
  highQuality: boolean;
}

/**
 * Dense multi-part 3D flower beds across the entire garden:
 * - Layered rose blossoms (inner bud + flared outer petals)
 * - Daisies (white/cream/blush radial petals + warm golden center)
 * - Lush green foliage cushions and stems underneath
 */
export function FloralBeds({ highQuality }: Props) {
  const roseOuterRef = useRef<THREE.InstancedMesh>(null);
  const roseInnerRef = useRef<THREE.InstancedMesh>(null);
  const daisyPetalRef = useRef<THREE.InstancedMesh>(null);
  const daisyCenterRef = useRef<THREE.InstancedMesh>(null);
  const stemLeafRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  // Sculpted velvety cupped rose blossom geometry (12 radial segments, organic ruffled petals)
  const roseOuterGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.115, 0.045, 0.09, 12, 2, false);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const a = Math.atan2(z, x);
      const ruffle = 1 + 0.19 * Math.sin(a * 5.0);
      if (y > 0.01) {
        p.setX(i, x * ruffle * 1.12);
        p.setZ(i, z * ruffle * 1.12);
        p.setY(i, y + 0.016 * Math.cos(a * 5.0));
      } else if (y > -0.02) {
        p.setX(i, x * 1.18);
        p.setZ(i, z * 1.18);
      }
    }
    g.computeVertexNormals();
    return g;
  }, []);

  // Multi-petal daisy geometry merged manually into one BufferGeometry for crisp 1-draw-call daisies!
  const daisyGeo = useMemo(() => {
    const petals = 8;
    const positions: number[] = [];
    const normals: number[] = [];
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const px = -sa;
      const pz = ca;
      const r0 = 0.025;
      const rMid = 0.08;
      const rTip = 0.135;
      const w = 0.028;

      const p0 = [ca * r0, 0.008, sa * r0];
      const p1 = [ca * rMid + px * w, 0.022, sa * rMid + pz * w];
      const p2 = [ca * rTip, 0.012, sa * rTip];
      const p3 = [ca * rMid - px * w, 0.022, sa * rMid - pz * w];

      // Two triangles per petal
      positions.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
      for (let k = 0; k < 6; k++) normals.push(0, 1, 0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    return geo;
  }, []);

  const targetRoses = highQuality ? 1650 : 880;
  const targetDaisies = highQuality ? 1150 : 620;

  const { roses, daisies, leaves } = useMemo(() => {
    let s = 42027;
    const rand = () => {
      s = (s * 1664525 + 1013904223) | 0;
      return ((s >>> 0) % 100000) / 100000;
    };

    const roseColors = [
      '#D9294F', // romantic crimson red
      '#F25C7E', // rose pink
      '#FFACC5', // blush pink
      '#FFF6EC', // flower white
      '#B57EDC', // soft lavender purple
      '#FFBA99', // warm peach
      '#E03E63', // deep berry rose
    ];

    const daisyColors = ['#FFF8EF', '#FFE4EC', '#E7D5FF', '#FFEAD2', '#FFF1D6'];

    interface FlowerItem {
      x: number;
      y: number;
      z: number;
      scale: number;
      rotY: number;
      tiltX: number;
      tiltZ: number;
      color: string;
    }

    const rList: FlowerItem[] = [];
    const dList: FlowerItem[] = [];
    const lList: { x: number; y: number; z: number; scale: number; rotY: number }[] = [];

    const addCluster = (cx: number, cz: number, count: number, spread: number, baseY = 0, favorRose = 0.65) => {
      for (let i = 0; i < count; i++) {
        const a = rand() * Math.PI * 2;
        const rr = Math.sqrt(rand()) * spread;
        const x = cx + Math.cos(a) * rr;
        const z = cz + Math.sin(a) * rr;
        if (isInsidePond(x, z, 0.22)) continue;
        const stemH = baseY + 0.14 + rand() * 0.26;
        lList.push({ x, y: baseY + stemH * 0.42, z, scale: 0.75 + rand() * 0.85, rotY: rand() * Math.PI * 2 });
        if (rand() < favorRose) {
          rList.push({
            x,
            y: stemH,
            z,
            scale: 0.78 + rand() * 0.78,
            rotY: rand() * Math.PI * 2,
            tiltX: (rand() - 0.5) * 0.42,
            tiltZ: (rand() - 0.5) * 0.42,
            color: roseColors[Math.floor(rand() * roseColors.length)],
          });
        } else {
          dList.push({
            x,
            y: stemH - 0.02,
            z,
            scale: 0.85 + rand() * 0.82,
            rotY: rand() * Math.PI * 2,
            tiltX: (rand() - 0.5) * 0.36,
            tiltZ: (rand() - 0.5) * 0.36,
            color: daisyColors[Math.floor(rand() * daisyColors.length)],
          });
        }
      }
    };

    // 1. ULTRA-DENSE Central Circular Flower Bed
    for (let i = 0; i < (highQuality ? 290 : 170); i++) {
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand()) * (CENTRAL_FLOWERBED_RADIUS - 0.28);
      const x = Math.cos(a) * rr;
      const z = Math.sin(a) * rr;
      // Mound height rises toward center
      const moundY = 0.28 + (1 - rr / CENTRAL_FLOWERBED_RADIUS) * 0.38;
      lList.push({ x, y: moundY - 0.05, z, scale: 0.95 + rand() * 0.65, rotY: rand() * Math.PI * 2 });
      const ringColor =
        rr < 0.75
          ? '#D9294F'
          : rr < 1.35
            ? rand() > 0.45 ? '#FFACC5' : '#FFF6EC'
            : roseColors[Math.floor(rand() * roseColors.length)];
      if (rand() < 0.74) {
        rList.push({
          x,
          y: moundY + 0.1 + rand() * 0.14,
          z,
          scale: 0.95 + rand() * 0.68,
          rotY: rand() * Math.PI * 2,
          tiltX: (rand() - 0.5) * 0.32,
          tiltZ: (rand() - 0.5) * 0.32,
          color: ringColor,
        });
      } else {
        dList.push({
          x,
          y: moundY + 0.08 + rand() * 0.12,
          z,
          scale: 0.95 + rand() * 0.7,
          rotY: rand() * Math.PI * 2,
          tiltX: (rand() - 0.5) * 0.3,
          tiltZ: (rand() - 0.5) * 0.3,
          color: daisyColors[Math.floor(rand() * daisyColors.length)],
        });
      }
    }

    // 2. Lush Floral Bank directly beneath the giant 2026 installation
    for (let i = 0; i < (highQuality ? 220 : 120); i++) {
      const lx = (rand() - 0.5) * 10.2;
      const lz = (rand() - 0.5) * 4.0;
      const h = 0.68 + Math.cos((lx / 5.2) * Math.PI * 0.45) * 0.34 + rand() * 0.2;
      const x = YEAR_SCULPTURE_POS[0] + lx;
      const z = YEAR_SCULPTURE_POS[2] + lz;
      lList.push({ x, y: h - 0.12, z, scale: 1.0 + rand() * 0.6, rotY: rand() * Math.PI * 2 });
      if (rand() < 0.68) {
        rList.push({
          x,
          y: h,
          z,
          scale: 1.05 + rand() * 0.72,
          rotY: rand() * Math.PI * 2,
          tiltX: (rand() - 0.5) * 0.35,
          tiltZ: (rand() - 0.5) * 0.35,
          color: roseColors[Math.floor(rand() * roseColors.length)],
        });
      } else {
        dList.push({
          x,
          y: h - 0.04,
          z,
          scale: 1.0 + rand() * 0.7,
          rotY: rand() * Math.PI * 2,
          tiltX: (rand() - 0.5) * 0.35,
          tiltZ: (rand() - 0.5) * 0.35,
          color: daisyColors[Math.floor(rand() * daisyColors.length)],
        });
      }
    }

    // 3. Promenade lush flower borders (both sides of main entrance path)
    for (let z = 6.2; z <= 22.8; z += 0.95) {
      addCluster(-3.85 + (rand() - 0.5) * 0.8, z, highQuality ? 16 : 9, 1.35, 0, 0.64);
      addCluster(3.85 + (rand() - 0.5) * 0.8, z, highQuality ? 16 : 9, 1.35, 0, 0.64);
    }

    // 4. Dedicated flower beds hugging every one of the 12 Memory Frames
    for (const m of MEMORY_SPOTS) {
      addCluster(m.position[0], m.position[2], highQuality ? 26 : 15, 1.65, 0, 0.72);
    }

    // 5. Lush floral beds around the Special Bench deck & East Pond
    addCluster(BENCH_POS[0] - 2.6, BENCH_POS[2] + 1.8, highQuality ? 24 : 12, 1.8, 0, 0.68);
    addCluster(BENCH_POS[0] + 2.8, BENCH_POS[2] + 1.6, highQuality ? 22 : 12, 1.6, 0, 0.68);

    // 6. Scatter rich garden flower beds everywhere else (never empty!)
    let tries = 0;
    while ((rList.length < targetRoses || dList.length < targetDaisies) && tries < 6500) {
      tries++;
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand()) * (GARDEN_RADIUS - 2.6);
      const x = Math.cos(a) * rr;
      const z = Math.sin(a) * rr;
      if (rr < CENTRAL_PLAZA_RADIUS + 0.6) continue;
      if (isInsidePond(x, z, 0.4)) continue;
      if (isOnWalkableArea(x, z)) continue;

      const y = 0.14 + rand() * 0.24;
      lList.push({ x, y: y * 0.5, z, scale: 0.85 + rand() * 0.8, rotY: rand() * Math.PI * 2 });

      if (rand() < 0.58 && rList.length < targetRoses) {
        rList.push({
          x,
          y,
          z,
          scale: 0.8 + rand() * 0.85,
          rotY: rand() * Math.PI * 2,
          tiltX: (rand() - 0.5) * 0.4,
          tiltZ: (rand() - 0.5) * 0.4,
          color: roseColors[Math.floor(rand() * roseColors.length)],
        });
      } else if (dList.length < targetDaisies) {
        dList.push({
          x,
          y: y - 0.02,
          z,
          scale: 0.88 + rand() * 0.85,
          rotY: rand() * Math.PI * 2,
          tiltX: (rand() - 0.5) * 0.35,
          tiltZ: (rand() - 0.5) * 0.35,
          color: daisyColors[Math.floor(rand() * daisyColors.length)],
        });
      }
    }

    return { roses: rList, daisies: dList, leaves: lList };
  }, [highQuality, targetRoses, targetDaisies]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (roseOuterRef.current && roseInnerRef.current) {
      roses.forEach((f, i) => {
        dummy.position.set(f.x, f.y, f.z);
        dummy.rotation.set(f.tiltX, f.rotY, f.tiltZ);
        dummy.scale.setScalar(f.scale);
        dummy.updateMatrix();
        roseOuterRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(f.x, f.y + 0.032 * f.scale, f.z);
        dummy.scale.setScalar(f.scale * 0.62);
        dummy.updateMatrix();
        roseInnerRef.current!.setMatrixAt(i, dummy.matrix);

        color.set(f.color);
        roseOuterRef.current!.setColorAt(i, color);
        color.multiplyScalar(1.25);
        roseInnerRef.current!.setColorAt(i, color);
      });
      roseOuterRef.current.instanceMatrix.needsUpdate = true;
      roseInnerRef.current.instanceMatrix.needsUpdate = true;
      if (roseOuterRef.current.instanceColor) roseOuterRef.current.instanceColor.needsUpdate = true;
      if (roseInnerRef.current.instanceColor) roseInnerRef.current.instanceColor.needsUpdate = true;
    }

    if (daisyPetalRef.current && daisyCenterRef.current) {
      daisies.forEach((f, i) => {
        dummy.position.set(f.x, f.y, f.z);
        dummy.rotation.set(f.tiltX, f.rotY, f.tiltZ);
        dummy.scale.setScalar(f.scale);
        dummy.updateMatrix();
        daisyPetalRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(f.x, f.y + 0.02 * f.scale, f.z);
        dummy.scale.setScalar(f.scale);
        dummy.updateMatrix();
        daisyCenterRef.current!.setMatrixAt(i, dummy.matrix);

        color.set(f.color);
        daisyPetalRef.current!.setColorAt(i, color);
      });
      daisyPetalRef.current.instanceMatrix.needsUpdate = true;
      daisyCenterRef.current.instanceMatrix.needsUpdate = true;
      if (daisyPetalRef.current.instanceColor) daisyPetalRef.current.instanceColor.needsUpdate = true;
    }

    if (stemLeafRef.current) {
      leaves.forEach((l, i) => {
        dummy.position.set(l.x, l.y * 0.65, l.z);
        dummy.rotation.set(0, l.rotY, 0);
        dummy.scale.set(l.scale * 0.22, l.scale * 0.068, l.scale * 0.22);
        dummy.updateMatrix();
        stemLeafRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(i % 2 === 0 ? '#183F25' : '#215231');
        stemLeafRef.current!.setColorAt(i, color);
      });
      stemLeafRef.current.instanceMatrix.needsUpdate = true;
      if (stemLeafRef.current.instanceColor) stemLeafRef.current.instanceColor.needsUpdate = true;
    }
  }, [roses, daisies, leaves]);

  // Subtle gentle garden breeze shimmer on the entire floral layer
  useFrame((state) => {
    if (groupRef.current) {
      const t = state.clock.elapsedTime;
      groupRef.current.rotation.z = Math.sin(t * 0.55) * 0.0018;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Smooth lush green foliage cushion leaves */}
      <instancedMesh ref={stemLeafRef} args={[undefined, undefined, leaves.length]}>
        <sphereGeometry args={[0.92, 8, 6]} />
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>

      {/* Layered Rose Outer Petals */}
      <instancedMesh ref={roseOuterRef} args={[roseOuterGeo, undefined, roses.length]}>
        <meshStandardMaterial roughness={0.5} metalness={0.03} />
      </instancedMesh>

      {/* Layered Rose Inner Bud */}
      <instancedMesh ref={roseInnerRef} args={[undefined, undefined, roses.length]}>
        <sphereGeometry args={[0.068, 8, 6]} />
        <meshStandardMaterial roughness={0.44} emissive="#2B0B14" emissiveIntensity={0.28} />
      </instancedMesh>

      {/* Multi-petal Daisies */}
      <instancedMesh ref={daisyPetalRef} args={[daisyGeo, undefined, daisies.length]}>
        <meshStandardMaterial roughness={0.48} side={THREE.DoubleSide} />
      </instancedMesh>

      {/* Daisy golden centers */}
      <instancedMesh ref={daisyCenterRef} args={[undefined, undefined, daisies.length]}>
        <sphereGeometry args={[0.036, 7, 6]} />
        <meshStandardMaterial color="#FFCC5C" emissive="#FFA834" emissiveIntensity={0.35} roughness={0.6} />
      </instancedMesh>
    </group>
  );
}
