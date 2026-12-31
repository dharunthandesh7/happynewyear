import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FAIRY_STRING_PAIRS, LAMP_SPOTS } from '../../utils/gardenLayout';
import { getGlowTexture } from '../../utils/proceduralTextures';

interface Props {
  dimmed?: boolean;
  finale?: boolean;
}

export function StreetLamps({ dimmed = false, finale = false }: Props) {
  const glowTex = useMemo(() => getGlowTexture('#FFE8B0', 'rgba(255,198,108,0.34)'), []);
  const fairyRef = useRef<THREE.InstancedMesh>(null);

  // Build catenary curve positions for all hanging fairy light strings
  const { wireGeometries, bulbPositions } = useMemo(() => {
    const wires: THREE.TubeGeometry[] = [];
    const bulbs: THREE.Vector3[] = [];

    for (const [ia, ib] of FAIRY_STRING_PAIRS) {
      const a = LAMP_SPOTS[ia];
      const b = LAMP_SPOTS[ib];
      if (!a || !b) continue;
      const pA = new THREE.Vector3(a.position[0], (a.height || 3.7) - 0.55, a.position[2]);
      const pB = new THREE.Vector3(b.position[0], (b.height || 3.7) - 0.55, b.position[2]);
      const dist = pA.distanceTo(pB);
      const sag = Math.min(0.56, 0.22 + dist * 0.045);

      const pts: THREE.Vector3[] = [];
      const steps = 14;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const p = new THREE.Vector3().lerpVectors(pA, pB, t);
        p.y -= 4 * sag * t * (1 - t);
        pts.push(p);
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      wires.push(new THREE.TubeGeometry(curve, 16, 0.012, 4, false));

      const bulbCount = Math.max(7, Math.floor(dist * 1.9));
      for (let k = 1; k < bulbCount; k++) {
        bulbs.push(curve.getPoint(k / bulbCount));
      }
    }

    return { wireGeometries: wires, bulbPositions: bulbs };
  }, []);

  useEffect(() => {
    const mesh = fairyRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    bulbPositions.forEach((p, i) => {
      dummy.position.copy(p);
      dummy.scale.setScalar(0.85 + ((i * 19) % 10) * 0.035);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      color.set(i % 5 === 0 ? '#FFE2A8' : '#FFF1CF');
      mesh.setColorAt(i, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [bulbPositions]);

  // Dispose generated tube geometries on unmount
  useEffect(() => {
    return () => {
      wireGeometries.forEach((g) => g.dispose());
    };
  }, [wireGeometries]);

  const lampIntensity = dimmed ? 0.65 : finale ? 3.1 : 2.35;
  const glowOpacity = dimmed ? 0.16 : finale ? 0.5 : 0.38;
  const pointIntensity = dimmed ? 4.5 : finale ? 26 : 17;

  // Curated key real point lights for gorgeous warm pools at silky-smooth 60 FPS (baked glow decals cover every lamp!)
  const activeLightIndices = useMemo(() => new Set([2, 3, 6, 7, 12, 13]), []);

  return (
    <group>
      {LAMP_SPOTS.map((lamp, idx) => {
        const h = lamp.height || 3.7;
        return (
          <group key={idx} position={lamp.position}>
            {/* Decorative cast-iron base */}
            <mesh position={[0, 0.18, 0]} castShadow>
              <cylinderGeometry args={[0.14, 0.24, 0.36, 10]} />
              <meshStandardMaterial color="#181A22" roughness={0.48} metalness={0.82} />
            </mesh>
            <mesh position={[0, 0.42, 0]}>
              <cylinderGeometry args={[0.09, 0.14, 0.16, 10]} />
              <meshStandardMaterial color="#1F222C" roughness={0.45} metalness={0.82} />
            </mesh>

            {/* Tapered pole */}
            <mesh position={[0, h / 2, 0]} castShadow>
              <cylinderGeometry args={[0.048, 0.082, h - 0.55, 8]} />
              <meshStandardMaterial color="#161820" roughness={0.42} metalness={0.86} />
            </mesh>

            {/* Crossbar */}
            <mesh position={[0, h - 0.55, 0]}>
              <boxGeometry args={[0.56, 0.045, 0.045]} />
              <meshStandardMaterial color="#1B1E28" roughness={0.42} metalness={0.82} />
            </mesh>

            {/* Vintage hexagonal lantern head */}
            <group position={[0, h - 0.06, 0]}>
              {/* Bottom cradle */}
              <mesh position={[0, -0.26, 0]}>
                <cylinderGeometry args={[0.19, 0.09, 0.1, 6]} />
                <meshStandardMaterial color="#161820" roughness={0.4} metalness={0.85} />
              </mesh>
              {/* Warm glowing glass pane */}
              <mesh position={[0, 0.02, 0]}>
                <cylinderGeometry args={[0.21, 0.16, 0.44, 6]} />
                <meshStandardMaterial
                  color="#FFF2CF"
                  emissive="#FFD07A"
                  emissiveIntensity={lampIntensity}
                  roughness={0.18}
                  toneMapped={false}
                />
              </mesh>
              {/* Inner bright filament core */}
              <mesh position={[0, 0.02, 0]}>
                <sphereGeometry args={[0.09, 10, 10]} />
                <meshBasicMaterial color="#FFF8E6" toneMapped={false} />
              </mesh>
              {/* Victorian tapered roof cap */}
              <mesh position={[0, 0.31, 0]}>
                <coneGeometry args={[0.28, 0.22, 6]} />
                <meshStandardMaterial color="#161820" roughness={0.38} metalness={0.88} />
              </mesh>
              <mesh position={[0, 0.44, 0]}>
                <sphereGeometry args={[0.055, 8, 8]} />
                <meshStandardMaterial color="#1F222C" roughness={0.35} metalness={0.9} />
              </mesh>

              {/* Soft volumetric-looking glow halo sprite */}
              <sprite scale={[3.4, 3.4, 1]}>
                <spriteMaterial
                  map={glowTex}
                  transparent
                  opacity={glowOpacity}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </sprite>

              {/* Selective real warm pool light on stone path */}
              {activeLightIndices.has(idx) && (
                <pointLight
                  position={[0, -0.1, 0]}
                  color="#FFC977"
                  intensity={pointIntensity}
                  distance={13}
                  decay={1.85}
                />
              )}
            </group>

            {/* Warm baked light pool decal on the ground around every lamp */}
            <mesh rotation-x={-Math.PI / 2} position={[0, 0.032, 0]}>
              <planeGeometry args={[5.4, 5.4]} />
              <meshBasicMaterial
                map={glowTex}
                color="#FFD085"
                transparent
                opacity={dimmed ? 0.06 : finale ? 0.24 : 0.16}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          </group>
        );
      })}

      {/* Dark hanging wires between lamps */}
      {wireGeometries.map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshBasicMaterial color="#141622" />
        </mesh>
      ))}

      {/* Instanced warm fairy light bulbs along every hanging string */}
      <instancedMesh ref={fairyRef} args={[undefined, undefined, bulbPositions.length]}>
        <sphereGeometry args={[0.048, 8, 8]} />
        <meshBasicMaterial color="#FFEAB8" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
