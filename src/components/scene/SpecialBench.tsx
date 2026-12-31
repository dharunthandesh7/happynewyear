import { useMemo } from 'react';
import { BENCH_POS, BENCH_ROT_Y, EXTRA_BENCHES } from '../../utils/gardenLayout';
import { getWoodTexture } from '../../utils/proceduralTextures';

export function SpecialBench() {
  const woodTex = useMemo(() => getWoodTexture(), []);

  return (
    <group>
      {/* Hero Special Bench on raised wooden deck beside the east reflective pond */}
      <group position={[BENCH_POS[0], 0, BENCH_POS[2]]} rotation={[0, BENCH_ROT_Y, 0]}>
        {/* Raised wooden deck platform */}
        <mesh position={[0, 0.11, 0]} receiveShadow castShadow>
          <boxGeometry args={[4.4, 0.22, 3.6]} />
          <meshStandardMaterial map={woodTex} color="#764C32" roughness={0.78} />
        </mesh>
        {/* Deck edge trim molding */}
        <mesh position={[0, 0.225, 0]} receiveShadow>
          <boxGeometry args={[4.52, 0.04, 3.72]} />
          <meshStandardMaterial map={woodTex} color="#543320" roughness={0.72} />
        </mesh>
        {/* Subtle front warm step */}
        <mesh position={[0, 0.055, 1.98]} receiveShadow castShadow>
          <boxGeometry args={[2.2, 0.11, 0.42]} />
          <meshStandardMaterial map={woodTex} color="#68412A" roughness={0.8} />
        </mesh>
        {/* Tiny recessed deck fairy lights along front edge */}
        {[-1.7, -0.85, 0, 0.85, 1.7].map((x, i) => (
          <mesh key={i} position={[x, 0.25, 1.72]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshBasicMaterial color="#FFEAB8" toneMapped={false} />
          </mesh>
        ))}

        {/* The Romantic Park Bench */}
        <BenchModel position={[0, 0.22, -0.05]} woodTex={woodTex} />
      </group>

      {/* Secondary peaceful wooden benches around the garden */}
      {EXTRA_BENCHES.map((b, i) => (
        <group key={i} position={b.position} rotation={[0, b.rotationY, 0]}>
          <BenchModel position={[0, 0, 0]} woodTex={woodTex} />
        </group>
      ))}
    </group>
  );
}

function BenchModel({
  position,
  woodTex,
}: {
  position: [number, number, number];
  woodTex: ReturnType<typeof getWoodTexture>;
}) {
  return (
    <group position={position}>
      {/* Seat slats */}
      {[-0.2, -0.07, 0.06, 0.19].map((z, i) => (
        <mesh key={i} position={[0, 0.44, z]} castShadow receiveShadow>
          <boxGeometry args={[1.68, 0.055, 0.11]} />
          <meshStandardMaterial map={woodTex} color="#8D5B3B" roughness={0.68} />
        </mesh>
      ))}
      {/* Backrest slats */}
      {[0.68, 0.84, 1.0].map((y, i) => (
        <mesh key={i} position={[0, y, -0.24 - i * 0.03]} rotation={[-0.18, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.68, 0.12, 0.05]} />
          <meshStandardMaterial map={woodTex} color="#845235" roughness={0.7} />
        </mesh>
      ))}
      {/* Ornate dark wrought-iron side legs & armrests */}
      {[-0.74, 0.74].map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          <mesh position={[0, 0.22, 0.16]} castShadow>
            <boxGeometry args={[0.06, 0.44, 0.06]} />
            <meshStandardMaterial color="#1A1D26" roughness={0.45} metalness={0.85} />
          </mesh>
          <mesh position={[0, 0.48, -0.2]} rotation={[-0.16, 0, 0]} castShadow>
            <boxGeometry args={[0.06, 0.96, 0.06]} />
            <meshStandardMaterial color="#1A1D26" roughness={0.45} metalness={0.85} />
          </mesh>
          {/* Armrest */}
          <mesh position={[0, 0.62, -0.02]}>
            <boxGeometry args={[0.07, 0.045, 0.5]} />
            <meshStandardMaterial color="#1F222C" roughness={0.4} metalness={0.85} />
          </mesh>
          <mesh position={[0, 0.52, 0.18]}>
            <boxGeometry args={[0.05, 0.2, 0.05]} />
            <meshStandardMaterial color="#1A1D26" roughness={0.45} metalness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
