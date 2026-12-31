import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import { loveConfig, MemoryItem } from '../../config/loveConfig';
import { MEMORY_SPOTS } from '../../utils/gardenLayout';
import { getMemoryFallbackTexture, getWoodTexture } from '../../utils/proceduralTextures';
import { useGameStore } from '../../store/useGameStore';

export function MemoryFrames() {
  const woodTex = useMemo(() => getWoodTexture(), []);
  return (
    <group>
      {MEMORY_SPOTS.map((spot, idx) => {
        const mem = loveConfig.memories[idx];
        if (!mem) return null;
        return (
          <MemoryFrameUnit
            key={mem.id}
            memory={mem}
            position={spot.position}
            rotationY={spot.rotationY}
            woodTex={woodTex}
            index={idx}
          />
        );
      })}
    </group>
  );
}

function MemoryFrameUnit({
  memory,
  position,
  rotationY,
  woodTex,
  index,
}: {
  memory: MemoryItem;
  position: [number, number, number];
  rotationY: number;
  woodTex: THREE.CanvasTexture;
  index: number;
}) {
  const fallback = useMemo(() => getMemoryFallbackTexture(memory.month, (index * 28 + 320) % 360), [memory.month, index]);
  const [photoTex, setPhotoTex] = useState<THREE.Texture>(fallback);
  const openMemory = useGameStore((s) => s.openMemory);

  // Load real user/default JPG photo gracefully without suspending the whole scene
  useEffect(() => {
    const loader = new THREE.TextureLoader();
    let active = true;
    loader.load(
      memory.image,
      (tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        setPhotoTex(tex);
      },
      undefined,
      () => {
        // Keep gorgeous fallback if image missing
      },
    );
    return () => {
      active = false;
    };
  }, [memory.image]);

  // Decorative mini rose garland coordinates wrapping around frame perimeter
  const frameRoses = useMemo(() => {
    const colors = ['#D9294F', '#FFACC5', '#FFF6EC', '#F25C7E', '#FFBA99'];
    const pts: { pos: [number, number, number]; color: string; s: number }[] = [];
    // Top border
    for (let i = 0; i < 9; i++) {
      pts.push({
        pos: [-0.72 + (i / 8) * 1.44, 0.56 + Math.sin(i * 2.1) * 0.04, 0.09],
        color: colors[(i + index) % colors.length],
        s: 0.068 + (i % 3) * 0.015,
      });
    }
    // Sides
    [-0.78, 0.78].forEach((x, si) => {
      for (let i = 0; i < 5; i++) {
        pts.push({
          pos: [x + Math.sin(i * 3.1 + si) * 0.04, -0.44 + (i / 4) * 0.88, 0.08],
          color: colors[(i + si * 2 + index) % colors.length],
          s: 0.056 + (i % 2) * 0.014,
        });
      }
    });
    return pts;
  }, [index]);

  const fairyBulbs = useMemo(() => {
    const arr: [number, number, number][] = [];
    for (let i = 0; i < 7; i++) {
      arr.push([-0.68 + (i / 6) * 1.36, 0.59, 0.14]);
    }
    for (let i = 0; i < 5; i++) {
      arr.push([-0.82, -0.36 + (i / 4) * 0.76, 0.12]);
      arr.push([0.82, -0.36 + (i / 4) * 0.76, 0.12]);
    }
    return arr;
  }, []);

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        openMemory(memory.id);
      }}
    >
      {/* Sturdy wooden standing easel posts */}
      {[-0.58, 0.58].map((x, i) => (
        <mesh key={i} position={[x, 0.85, 0]} castShadow>
          <boxGeometry args={[0.1, 1.75, 0.1]} />
          <meshStandardMaterial map={woodTex} color="#5C3824" roughness={0.78} />
        </mesh>
      ))}
      <mesh position={[0, 0.42, 0]}>
        <boxGeometry args={[1.28, 0.09, 0.08]} />
        <meshStandardMaterial map={woodTex} color="#5C3824" roughness={0.78} />
      </mesh>

      {/* Ornate gold-edged 3D photo frame body */}
      <group position={[0, 1.48, 0]}>
        {/* Outer frame backing */}
        <mesh castShadow>
          <boxGeometry args={[1.64, 1.24, 0.12]} />
          <meshStandardMaterial color="#2D1D16" roughness={0.6} metalness={0.25} />
        </mesh>
        {/* Warm antique gold inner molding */}
        <mesh position={[0, 0, 0.055]}>
          <boxGeometry args={[1.5, 1.1, 0.04]} />
          <meshStandardMaterial color="#D9B06B" roughness={0.34} metalness={0.72} />
        </mesh>
        {/* The actual glowing photograph surface */}
        <mesh position={[0, 0, 0.082]}>
          <planeGeometry args={[1.38, 0.99]} />
          <meshStandardMaterial
            map={photoTex}
            emissiveMap={photoTex}
            emissive="#FFF4E0"
            emissiveIntensity={0.48}
            roughness={0.4}
          />
        </mesh>

        {/* Subtle warm overhead gallery lip lamp */}
        <mesh position={[0, 0.69, 0.16]} rotation={[0.45, 0, 0]}>
          <boxGeometry args={[0.48, 0.05, 0.12]} />
          <meshStandardMaterial color="#1D1F28" metalness={0.85} roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.66, 0.18]}>
          <boxGeometry args={[0.4, 0.025, 0.05]} />
          <meshBasicMaterial color="#FFEAB8" toneMapped={false} />
        </mesh>

        {/* Tiny month plaque below frame */}
        <mesh position={[0, -0.7, 0.07]}>
          <boxGeometry args={[0.88, 0.17, 0.04]} />
          <meshStandardMaterial color="#2A1B16" roughness={0.5} metalness={0.35} />
        </mesh>
        <Text
          position={[0, -0.7, 0.095]}
          fontSize={0.092}
          color="#FFDFA0"
          anchorX="center"
          anchorY="middle"
          font={undefined}
        >
          {memory.month}
        </Text>

        {/* Decorative roses & leaves crowning the photo frame */}
        {frameRoses.map((r, i) => (
          <group key={i} position={r.pos}>
            <mesh>
              <dodecahedronGeometry args={[r.s, 0]} />
              <meshStandardMaterial color={r.color} roughness={0.55} />
            </mesh>
            {i % 2 === 0 && (
              <mesh position={[0.04, -0.02, -0.02]} scale={[1.4, 0.5, 0.8]}>
                <dodecahedronGeometry args={[0.055, 0]} />
                <meshStandardMaterial color="#215434" roughness={0.85} />
              </mesh>
            )}
          </group>
        ))}

        {/* Tiny glowing fairy lights framing the photograph */}
        {fairyBulbs.map((bp, i) => (
          <mesh key={i} position={bp}>
            <sphereGeometry args={[0.024, 6, 6]} />
            <meshBasicMaterial color="#FFF0C6" toneMapped={false} />
          </mesh>
        ))}
      </group>

      {/* Warm gallery light pool decal on the ground (zero pointLight shader cost!) */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.036, 0.85]}>
        <circleGeometry args={[1.65, 24]} />
        <meshBasicMaterial
          color="#FFD085"
          transparent
          opacity={0.14}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}
