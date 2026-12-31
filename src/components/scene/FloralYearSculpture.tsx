import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { loveConfig } from '../../config/loveConfig';
import { YEAR_SCULPTURE_POS } from '../../utils/gardenLayout';
import { buildYearFlowerData } from '../../utils/yearSampler';
import { getGlowTexture } from '../../utils/proceduralTextures';
import { useGameStore } from '../../store/useGameStore';

interface Props {
  highQuality: boolean;
}

/**
 * Giant sculptural floral installation:
 * - Default: "2026" formed physically from thousands of individual white 3D flowers + embedded fairy lights.
 * - At countdown zero: explodes into swirling petals, spirals dramatically, and reforms as vibrant red/pink/peach/gold "2027".
 */
export function FloralYearSculpture({ highQuality }: Props) {
  const flowerMeshRef = useRef<THREE.InstancedMesh>(null);
  const fairyMeshRef = useRef<THREE.InstancedMesh>(null);
  const sparkleRef = useRef<THREE.Points>(null);
  const morphRef = useRef(0); // 0 = 2026, 1 = 2027

  const flowerCount = highQuality ? 2600 : 1400;
  const fairyCount = highQuality ? 260 : 140;

  const yearData = useMemo(
    () =>
      buildYearFlowerData(
        String(loveConfig.startingYear),
        String(loveConfig.celebrationYear),
        flowerCount,
        fairyCount,
      ),
    [flowerCount, fairyCount],
  );

  // Crisp delicate cupped rose blossom geometry so individual white flowers read clearly!
  const flowerGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.095, 0.04, 0.065, 8, 1, false);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const a = Math.atan2(z, x);
      const ruffle = 1 + 0.25 * Math.sin(a * 5.0);
      if (y > 0) {
        p.setX(i, x * ruffle * 1.15);
        p.setZ(i, z * ruffle * 1.15);
        p.setY(i, y + 0.015 * Math.cos(a * 5.0));
      }
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);
  const whitePalette = useMemo(
    () => [
      new THREE.Color('#FFFBF4'),
      new THREE.Color('#FFF4E4'),
      new THREE.Color('#F5F2FF'),
      new THREE.Color('#FFEFE6'),
    ],
    [],
  );
  const finalePalette = useMemo(
    () => [
      new THREE.Color('#D9294F'), // rose red
      new THREE.Color('#FF6F96'), // vibrant pink
      new THREE.Color('#FFBA99'), // peach
      new THREE.Color('#FFD58A'), // warm gold
      new THREE.Color('#FF9EBC'), // blush pink
    ],
    [],
  );

  const glowTex = useMemo(() => getGlowTexture('#FFF8E6', 'rgba(255,213,138,0.28)'), []);

  // Precomputed per-flower color indices and scales
  const meta = useMemo(() => {
    const scales = new Float32Array(flowerCount);
    const rots = new Float32Array(flowerCount * 2);
    const colorIdx = new Uint8Array(flowerCount);
    for (let i = 0; i < flowerCount; i++) {
      scales[i] = 0.85 + Math.random() * 0.78;
      rots[i * 2] = Math.random() * Math.PI * 2;
      rots[i * 2 + 1] = Math.PI * 0.5 + (Math.random() - 0.5) * 0.65; // face mostly forward (+Z)
      colorIdx[i] = Math.floor(Math.random() * 5);
    }
    return { scales, rots, colorIdx };
  }, [flowerCount]);

  // Subtle ambient sparkling dust drifting around the floral year sculpture
  const sparkleGeo = useMemo(() => {
    const count = 220;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 11.4;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 4.4;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 2.2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return geo;
  }, []);

  // Initialize colors on mount
  useEffect(() => {
    const fMesh = flowerMeshRef.current;
    if (!fMesh) return;
    for (let i = 0; i < flowerCount; i++) {
      fMesh.setColorAt(i, whitePalette[i % whitePalette.length]);
    }
    if (fMesh.instanceColor) fMesh.instanceColor.needsUpdate = true;
  }, [flowerCount, whitePalette]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const yearMorphed = useGameStore.getState().yearMorphed;

    const targetMorph = yearMorphed ? 1 : 0;
    // Dramatic ~1.6s swirl morph on New Year so 2027 blooms crisply right after the cake cut!
    const prevMorph = morphRef.current;
    if (Math.abs(targetMorph - prevMorph) > 0.001) {
      const speed = targetMorph === 1 ? 0.62 : 1.4;
      morphRef.current = THREE.MathUtils.clamp(
        prevMorph + Math.sign(targetMorph - prevMorph) * dt * speed,
        0,
        1,
      );
    }

    const p = morphRef.current;
    // Smooth ease in-out for resting positions
    const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    // Bell curve peaks at 1.0 mid-transition for huge petal vortex swirl!
    const swirlEnv = Math.sin(p * Math.PI);

    const fMesh = flowerMeshRef.current;
    const lMesh = fairyMeshRef.current;
    const colorChanging = Math.abs(targetMorph - prevMorph) > 0.001 || (p > 0.001 && p < 0.999);

    if (fMesh) {
      const posA = yearData.positions2026;
      const posB = yearData.positions2027;
      const seeds = yearData.swirlSeeds;
      const floatY = Math.sin(t * 0.72) * 0.14;

      for (let i = 0; i < flowerCount; i++) {
        const i3 = i * 3;
        let x = THREE.MathUtils.lerp(posA[i3], posB[i3], ease);
        let y = THREE.MathUtils.lerp(posA[i3 + 1], posB[i3 + 1], ease) + floatY;
        let z = THREE.MathUtils.lerp(posA[i3 + 2], posB[i3 + 2], ease);

        if (swirlEnv > 0.001) {
          const ph = seeds[i3];
          const rad = seeds[i3 + 1];
          const hy = seeds[i3 + 2];
          const swirlAngle = ph + p * Math.PI * 3.6;
          x += Math.cos(swirlAngle) * rad * swirlEnv;
          y += (hy + Math.sin(swirlAngle * 1.4) * 1.6) * swirlEnv;
          z += Math.sin(swirlAngle) * rad * 0.95 * swirlEnv;
        }

        // Gentle organic breathe shimmer
        const breath = 1 + Math.sin(t * 2.0 + i * 0.17) * 0.06;
        dummy.position.set(x, y, z);
        dummy.rotation.set(
          meta.rots[i * 2 + 1] + swirlEnv * (t * 4.5 + i),
          meta.rots[i * 2] + swirlEnv * (t * 3.2),
          0,
        );
        dummy.scale.setScalar(meta.scales[i] * breath * (1 + swirlEnv * 0.35));
        dummy.updateMatrix();
        fMesh.setMatrixAt(i, dummy.matrix);

        if (colorChanging || p === 1 || p === 0) {
          const wc = whitePalette[i % whitePalette.length];
          const fc = finalePalette[meta.colorIdx[i]];
          tmpColor.copy(wc).lerp(fc, ease);
          fMesh.setColorAt(i, tmpColor);
        }
      }
      fMesh.instanceMatrix.needsUpdate = true;
      if (fMesh.instanceColor && (colorChanging || prevMorph !== morphRef.current)) {
        fMesh.instanceColor.needsUpdate = true;
      }
    }

    if (lMesh) {
      const fA = yearData.fairyPositions2026;
      const fB = yearData.fairyPositions2027;
      const floatY = Math.sin(t * 0.72) * 0.14;
      for (let i = 0; i < fairyCount; i++) {
        const i3 = i * 3;
        const x = THREE.MathUtils.lerp(fA[i3], fB[i3], ease);
        const y = THREE.MathUtils.lerp(fA[i3 + 1], fB[i3 + 1], ease) + floatY;
        const z = THREE.MathUtils.lerp(fA[i3 + 2], fB[i3 + 2], ease) + Math.sin(t * 2 + i) * 0.05;
        const twinkle = 0.75 + 0.55 * Math.sin(t * 3.4 + i * 1.9);
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(twinkle * (swirlEnv > 0.05 ? 1.5 : 1));
        dummy.updateMatrix();
        lMesh.setMatrixAt(i, dummy.matrix);
      }
      lMesh.instanceMatrix.needsUpdate = true;
    }

    if (sparkleRef.current) {
      sparkleRef.current.rotation.y = Math.sin(t * 0.18) * 0.08;
      sparkleRef.current.position.y = Math.sin(t * 0.6) * 0.15;
    }
  });

  const yearMorphed = useGameStore((s) => s.yearMorphed);

  return (
    <group position={YEAR_SCULPTURE_POS}>
      {/* Soft halo aura behind the floral digits so they glow romantically across the entire garden */}
      <sprite position={[0, 0, -0.8]} scale={[15.5, 6.2, 1]}>
        <spriteMaterial
          map={glowTex}
          color={yearMorphed ? '#FF8FAB' : '#DCE8FF'}
          transparent
          opacity={yearMorphed ? 0.36 : 0.24}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Instanced 3D flowers forming giant 2026 -> 2027 (subtle glow so every petal reads crisply!) */}
      <instancedMesh
        ref={flowerMeshRef}
        args={[flowerGeo, undefined, flowerCount]}
        frustumCulled={false}
      >
        <meshStandardMaterial
          color="#FFFFFF"
          emissive={yearMorphed ? '#FF5E74' : '#FFF0DC'}
          emissiveIntensity={yearMorphed ? 0.36 : 0.26}
          roughness={0.58}
          metalness={0.02}
        />
      </instancedMesh>

      {/* Embedded warm twinkling fairy lights inside the floral numbers */}
      <instancedMesh
        ref={fairyMeshRef}
        args={[undefined, undefined, fairyCount]}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.048, 8, 8]} />
        <meshBasicMaterial
          color={yearMorphed ? '#FFE299' : '#FFF5DC'}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Sparkling stardust floating around the sculpture */}
      <points ref={sparkleRef} geometry={sparkleGeo}>
        <pointsMaterial
          map={glowTex}
          color={yearMorphed ? '#FFD58A' : '#FFF8EF'}
          size={0.22}
          transparent
          opacity={0.78}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Subtle warm uplight illuminating the floral sculpture & floral bank below */}
      <pointLight
        position={[0, -1.4, 3.2]}
        color={yearMorphed ? '#FFB58A' : '#FFE8C8'}
        intensity={yearMorphed ? 34 : 20}
        distance={20}
        decay={1.65}
      />
    </group>
  );
}
