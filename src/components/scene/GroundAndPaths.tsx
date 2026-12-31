import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  CENTRAL_FLOWERBED_RADIUS,
  CENTRAL_PLAZA_RADIUS,
  GARDEN_RADIUS,
  YEAR_SCULPTURE_POS,
  generateStonePathTiles,
  isInsidePond,
  isOnWalkableArea,
} from '../../utils/gardenLayout';
import {
  getGrassGroundTexture,
  getPlazaStoneTexture,
  getStoneTileTexture,
} from '../../utils/proceduralTextures';

interface Props {
  highQuality: boolean;
}

export function GroundAndPaths({ highQuality }: Props) {
  const grassBladeRef = useRef<THREE.InstancedMesh>(null);
  const stoneRef = useRef<THREE.InstancedMesh>(null);

  const groundTex = useMemo(() => getGrassGroundTexture(), []);
  const stoneTex = useMemo(() => getStoneTileTexture(), []);
  const plazaTex = useMemo(() => getPlazaStoneTexture(), []);

  const tiles = useMemo(() => generateStonePathTiles(), []);

  // Build grass blade tuft geometry (crossed slender curved blades)
  const grassGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(0.11, 0.28, 1, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) + 0.14;
      pos.setY(i, y);
      // Taper tip
      if (y > 0.22) {
        pos.setX(i, pos.getX(i) * 0.18);
      } else if (y > 0.1) {
        pos.setX(i, pos.getX(i) * 0.72);
      }
      // Subtle bend
      pos.setZ(i, y * y * 0.65);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const grassMat = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#2B5B3B',
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      mat.userData.shader = shader;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uTime;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vec4 wp = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
           float sway = sin(uTime * 1.45 + wp.x * 0.55 + wp.z * 0.42) * 0.065;
           float gust = cos(uTime * 0.7 + wp.z * 0.25) * 0.03;
           float weight = clamp(transformed.y / 0.28, 0.0, 1.0);
           transformed.x += (sway + gust) * weight * weight;`,
        );
    };
    return mat;
  }, []);

  const grassCount = highQuality ? 2600 : 1200;

  useEffect(() => {
    const mesh = stoneRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    tiles.forEach((t, i) => {
      dummy.position.set(t.x, 0.025, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(t.w, 1, t.d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Warm subtle sandstone variety
      const shade = 0.84 + ((i * 37) % 100) / 360;
      color.setRGB(shade * 1.02, shade * 0.96, shade * 0.9);
      mesh.setColorAt(i, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [tiles]);

  useEffect(() => {
    const mesh = grassBladeRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let placed = 0;
    let tries = 0;
    while (placed < grassCount && tries < grassCount * 6) {
      tries++;
      const angle = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * (GARDEN_RADIUS - 0.8);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      if (isInsidePond(x, z, 0.45)) continue;
      // Keep main plaza & promenade stepping stones completely manicured (grass stays along borders & outer meadow)
      if (Math.hypot(x, z) < CENTRAL_PLAZA_RADIUS + 0.12 && Math.hypot(x, z) > CENTRAL_FLOWERBED_RADIUS + 0.15) continue;
      if (Math.abs(x) < 2.15 && z >= 5.2 && z <= 25.0) continue;
      if (isOnWalkableArea(x, z)) continue;

      dummy.position.set(x, 0, z);
      dummy.rotation.set((Math.random() - 0.5) * 0.16, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.16);
      const sc = 0.75 + Math.random() * 0.95;
      dummy.scale.set(sc * 1.1, sc, sc);
      dummy.updateMatrix();
      mesh.setMatrixAt(placed, dummy.matrix);

      const gShade = 0.65 + Math.random() * 0.55;
      color.setRGB(0.18 * gShade, 0.42 * gShade, 0.24 * gShade);
      mesh.setColorAt(placed, color);
      placed++;
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [grassCount]);

  useFrame((state) => {
    const shader = grassMat.userData.shader;
    if (shader) {
      shader.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  // Ring of decorative curb stones around central circular flowerbed
  const curbStones = useMemo(() => {
    const arr: { x: number; z: number; rotY: number }[] = [];
    const n = 34;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      arr.push({
        x: Math.cos(a) * CENTRAL_FLOWERBED_RADIUS,
        z: Math.sin(a) * CENTRAL_FLOWERBED_RADIUS,
        rotY: -a + Math.PI / 2,
      });
    }
    return arr;
  }, []);

  // Outer stone rim of central plaza
  const plazaRimStones = useMemo(() => {
    const arr: { x: number; z: number; rotY: number }[] = [];
    const n = 56;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      arr.push({
        x: Math.cos(a) * (CENTRAL_PLAZA_RADIUS + 0.08),
        z: Math.sin(a) * (CENTRAL_PLAZA_RADIUS + 0.08),
        rotY: -a + Math.PI / 2,
      });
    }
    return arr;
  }, []);

  return (
    <group>
      {/* Rolling dark mossy garden terrain extending beyond horizon fog */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow position={[0, 0, 0]}>
        <circleGeometry args={[62, 64]} />
        <meshStandardMaterial
          map={groundTex.map}
          bumpMap={groundTex.bump}
          bumpScale={0.08}
          color="#3A6B4A"
          roughness={0.95}
          metalness={0.02}
        />
      </mesh>

      {/* Central circular stone plaza */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]} receiveShadow>
        <circleGeometry args={[CENTRAL_PLAZA_RADIUS, 64]} />
        <meshStandardMaterial
          map={plazaTex}
          color="#A69F96"
          roughness={0.82}
          metalness={0.08}
        />
      </mesh>

      {/* Subtle warm golden inlaid countdown circle ring */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.028, 0]}>
        <ringGeometry args={[CENTRAL_FLOWERBED_RADIUS + 1.48, CENTRAL_FLOWERBED_RADIUS + 1.56, 64]} />
        <meshBasicMaterial color="#FFD58A" transparent opacity={0.45} />
      </mesh>

      {/* Central plaza rim stones */}
      {plazaRimStones.map((s, i) => (
        <mesh key={`pr-${i}`} position={[s.x, 0.04, s.z]} rotation={[0, s.rotY, 0]} receiveShadow>
          <boxGeometry args={[0.68, 0.09, 0.34]} />
          <meshStandardMaterial color="#7C7771" roughness={0.88} />
        </mesh>
      ))}

      {/* Central circular flowerbed raised soil mound & stone border */}
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <cylinderGeometry args={[CENTRAL_FLOWERBED_RADIUS - 0.1, CENTRAL_FLOWERBED_RADIUS + 0.05, 0.24, 48]} />
        <meshStandardMaterial color="#2D221C" roughness={0.98} />
      </mesh>
      <mesh position={[0, 0.2, 0]} receiveShadow>
        <cylinderGeometry args={[CENTRAL_FLOWERBED_RADIUS - 0.25, CENTRAL_FLOWERBED_RADIUS - 0.05, 0.18, 40]} />
        <meshStandardMaterial color="#21462E" roughness={0.95} />
      </mesh>
      {curbStones.map((s, i) => (
        <mesh key={`cb-${i}`} position={[s.x, 0.15, s.z]} rotation={[0, s.rotY, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.3, 0.24]} />
          <meshStandardMaterial color="#8E867E" roughness={0.85} />
        </mesh>
      ))}

      {/* Curved rectangular stepping stone pathways (instanced) */}
      <instancedMesh
        ref={stoneRef}
        args={[undefined, undefined, tiles.length]}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[1, 0.055, 1]} />
        <meshStandardMaterial
          map={stoneTex.map}
          bumpMap={stoneTex.bump}
          bumpScale={0.04}
          roughness={0.84}
          metalness={0.04}
        />
      </instancedMesh>

      {/* Subtle terraced flower-bed mound underneath the giant 2026 floral sculpture */}
      <group position={[YEAR_SCULPTURE_POS[0], 0, YEAR_SCULPTURE_POS[2]]}>
        <mesh position={[0, 0.42, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[4.9, 5.6, 0.85, 40]} />
          <meshStandardMaterial color="#20422C" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.18, 0]} scale={[1.1, 1, 0.52]} receiveShadow>
          <cylinderGeometry args={[5.5, 5.8, 0.36, 40]} />
          <meshStandardMaterial color="#7C746C" roughness={0.9} />
        </mesh>
      </group>

      {/* Wind-swaying instanced grass blades */}
      <instancedMesh
        ref={grassBladeRef}
        args={[grassGeo, grassMat, grassCount]}
        frustumCulled={false}
      />

      {/* Romantic wrought-iron low garden perimeter ring */}
      <GardenPerimeterFence />
    </group>
  );
}

function GardenPerimeterFence() {
  const posts = useMemo(() => {
    const arr: { x: number; z: number; rotY: number }[] = [];
    const n = 44;
    const r = GARDEN_RADIUS - 2.0;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      arr.push({
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        rotY: -a,
      });
    }
    return arr;
  }, []);

  return (
    <group>
      {/* Low circular hedge + wrought iron rail backing */}
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[GARDEN_RADIUS - 1.5, GARDEN_RADIUS - 1.1, 0.9, 64, 1, true]} />
        <meshStandardMaterial color="#163020" roughness={0.96} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[GARDEN_RADIUS - 2.0, 0.045, 8, 96]} />
        <meshStandardMaterial color="#1E2028" roughness={0.5} metalness={0.75} />
      </mesh>
      {posts.map((p, i) => (
        <mesh key={i} position={[p.x, 0.55, p.z]}>
          <cylinderGeometry args={[0.06, 0.08, 1.1, 8]} />
          <meshStandardMaterial color="#1B1D26" roughness={0.5} metalness={0.8} />
        </mesh>
      ))}
    </group>
  );
}
