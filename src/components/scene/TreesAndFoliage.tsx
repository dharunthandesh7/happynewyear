import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { GARDEN_RADIUS } from '../../utils/gardenLayout';

export function TreesAndFoliage() {
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const bushRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);

  const { trees, canopies, bushes } = useMemo(() => {
    const treeArr: { x: number; z: number; h: number; r: number; rot: number }[] = [];
    const canopyArr: { x: number; y: number; z: number; sx: number; sy: number; sz: number; color: string }[] = [];
    const bushArr: { x: number; y: number; z: number; sx: number; sy: number; sz: number; color: string }[] = [];

    const treeColors = ['#183B29', '#1F4931', '#143324', '#265338'];
    const bushColors = ['#1D472E', '#245536', '#193D28', '#2C613E'];

    // Ring of tall lush moonlit trees enclosing the garden horizon with zero empty background
    const ringCount = 34;
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2 + Math.sin(i * 4.1) * 0.06;
      const dist = GARDEN_RADIUS - 0.5 + (i % 3) * 3.4 + Math.cos(i * 2.7) * 1.4;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      // Keep direct entrance camera view slightly clear behind z > 24
      if (z > 23.5 && Math.abs(x) < 6.0) continue;

      const h = 4.6 + ((i * 19) % 10) * 0.42;
      const r = 0.24 + ((i * 11) % 5) * 0.03;
      treeArr.push({ x, z, h, r, rot: i * 1.3 });

      const puffs = 5;
      for (let p = 0; p < puffs; p++) {
        const pa = (p / puffs) * Math.PI * 2 + i;
        const rad = p === 0 ? 0 : 1.05 + (p % 2) * 0.45;
        const cy = h * 0.72 + (p === 0 ? 1.4 : (p % 2) * 0.55);
        const s = 1.65 + ((i * 7 + p * 13) % 10) * 0.11;
        canopyArr.push({
          x: x + Math.cos(pa) * rad,
          y: cy,
          z: z + Math.sin(pa) * rad,
          sx: s * 1.15,
          sy: s * 0.88,
          sz: s * 1.1,
          color: treeColors[(i + p) % treeColors.length],
        });
      }
    }

    // Lush second-tier background silhouette trees for depth
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + 0.14;
      const dist = GARDEN_RADIUS + 10.5 + (i % 2) * 4.5;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      const s = 3.2 + ((i * 13) % 8) * 0.25;
      canopyArr.push({
        x,
        y: 4.2 + (i % 3) * 1.1,
        z,
        sx: s * 1.25,
        sy: s * 1.05,
        sz: s * 1.25,
        color: '#0E241C',
      });
    }

    // Dense rounded flowering shrubs lining perimeter hedge & pond corners
    for (let i = 0; i < 95; i++) {
      const a = (i / 95) * Math.PI * 2;
      const dist = GARDEN_RADIUS - 3.0 + Math.sin(i * 3.7) * 1.2;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      if (z > 22.8 && Math.abs(x) < 4.5) continue;
      const s = 0.72 + ((i * 17) % 10) * 0.085;
      bushArr.push({
        x,
        y: s * 0.55,
        z,
        sx: s * 1.32,
        sy: s * 0.85,
        sz: s * 1.2,
        color: bushColors[i % bushColors.length],
      });
    }

    // Accent ornamental shrubs flanking the giant 2026 sculpture backdrop
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const k = Math.floor(i / 2);
      bushArr.push({
        x: side * (5.2 + k * 0.78),
        y: 0.65 + (k % 2) * 0.22,
        z: -8.8 - k * 0.25,
        sx: 1.0 + (k % 3) * 0.25,
        sy: 0.9 + (k % 2) * 0.25,
        sz: 1.0,
        color: bushColors[(i + 1) % bushColors.length],
      });
    }

    return { trees: treeArr, canopies: canopyArr, bushes: bushArr };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (trunkRef.current) {
      trees.forEach((t, i) => {
        dummy.position.set(t.x, t.h * 0.45, t.z);
        dummy.rotation.set(0, t.rot, (i % 2 === 0 ? 1 : -1) * 0.03);
        dummy.scale.set(t.r, t.h * 0.9, t.r);
        dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, dummy.matrix);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
    }

    if (canopyRef.current) {
      canopies.forEach((c, i) => {
        dummy.position.set(c.x, c.y, c.z);
        dummy.rotation.set(i * 0.2, i * 0.8, 0);
        dummy.scale.set(c.sx, c.sy, c.sz);
        dummy.updateMatrix();
        canopyRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(c.color);
        canopyRef.current!.setColorAt(i, color);
      });
      canopyRef.current.instanceMatrix.needsUpdate = true;
      if (canopyRef.current.instanceColor) canopyRef.current.instanceColor.needsUpdate = true;
    }

    if (bushRef.current) {
      bushes.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, i * 0.9, 0);
        dummy.scale.set(b.sx, b.sy, b.sz);
        dummy.updateMatrix();
        bushRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(b.color);
        bushRef.current!.setColorAt(i, color);
      });
      bushRef.current.instanceMatrix.needsUpdate = true;
      if (bushRef.current.instanceColor) bushRef.current.instanceColor.needsUpdate = true;
    }
  }, [trees, canopies, bushes]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]} castShadow>
        <cylinderGeometry args={[0.55, 1, 1, 8]} />
        <meshStandardMaterial color="#38251C" roughness={0.94} />
      </instancedMesh>

      <instancedMesh ref={canopyRef} args={[undefined, undefined, canopies.length]} castShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={0.9} metalness={0.0} />
      </instancedMesh>

      <instancedMesh ref={bushRef} args={[undefined, undefined, bushes.length]} receiveShadow castShadow>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={0.92} />
      </instancedMesh>
    </group>
  );
}
