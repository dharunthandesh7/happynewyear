import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CAKE_TABLE_POS } from '../../utils/gardenLayout';
import { getGlowTexture } from '../../utils/proceduralTextures';
import { inputState, useGameStore } from '../../store/useGameStore';
import { loveConfig } from '../../config/loveConfig';

/**
 * Romantic 2026 Celebration Cake Table positioned on the central plaza
 * right in front of the giant glowing floral 2026 installation.
 * Includes a detailed multi-tier frosted cake, lit candles, champagne flutes,
 * animated cake knife, parting slice, and dramatic golden cut-sparkle burst!
 */
export function CakeTable2026() {
  const knifeRef = useRef<THREE.Group>(null);
  const sliceRef = useRef<THREE.Group>(null);
  const flameRefs = useRef<(THREE.Mesh | null)[]>([]);
  const cutFlashRef = useRef<THREE.Sprite>(null);
  const glowTex = useMemo(() => getGlowTexture('#FFF0B8', 'rgba(255,196,110,0.45)'), []);

  // Crisp gold topper plaque reading "2026" (switches to "2027" when cut!)
  const yearMorphed = useGameStore((s) => s.yearMorphed);
  const topperTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 128);
    ctx.fillStyle = yearMorphed ? '#FFD58A' : '#FFF8EF';
    ctx.font = 'bold 78px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = yearMorphed ? '#FF8FB1' : '#FFD58A';
    ctx.shadowBlur = 14;
    ctx.fillText(
      String(yearMorphed ? loveConfig.celebrationYear : loveConfig.startingYear),
      128,
      68,
    );
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [yearMorphed]);

  const tableRoses = useMemo(() => {
    const cols = ['#D9294F', '#FFACC5', '#FFF6EC', '#FF8FB1'];
    return Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return {
        x: Math.cos(a) * 0.42,
        z: Math.sin(a) * 0.42,
        color: cols[i % cols.length],
      };
    });
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const cut = inputState.cakeCutValue; // 0 intact -> 1 sliced!

    // Candle flames dance warmly
    flameRefs.current.forEach((f, i) => {
      if (!f) return;
      const flicker = 0.88 + Math.sin(t * 14 + i * 2.1) * 0.16;
      f.scale.set(flicker * 0.9, flicker * 1.15, flicker * 0.9);
    });

    // Cake knife lowers gracefully straight into the front of the cake during cutCake beat!
    if (knifeRef.current) {
      const phase = useGameStore.getState().phase;
      const storyBeat = useGameStore.getState().storyBeat;
      const active = phase === 'story' && (storyBeat === 'cutCake' || storyBeat === 'celebrate');
      knifeRef.current.visible = active || cut > 0.01;
      // Start hovering right above cake, sweep smoothly downward into first cut!
      const kY = THREE.MathUtils.lerp(1.42, 1.01, Math.min(1, cut));
      const kTilt = THREE.MathUtils.lerp(0.28, 0.04, Math.min(1, cut));
      knifeRef.current.position.set(0.02, kY, 0.24);
      knifeRef.current.rotation.set(kTilt, 0, -0.06);
    }

    // Wedge slice gently slides outward right after the first cut!
    if (sliceRef.current) {
      const slide = Math.max(0, (cut - 0.55) / 0.45);
      sliceRef.current.position.set(0, 0, slide * 0.16);
      sliceRef.current.rotation.y = slide * 0.12;
    }

    // Burst golden flash right at the instant of the first cut
    if (cutFlashRef.current) {
      const burstWindow = cut > 0.5 && cut < 1.0 ? Math.sin(((cut - 0.5) / 0.5) * Math.PI) : 0;
      const sc = 0.5 + burstWindow * 3.2;
      cutFlashRef.current.scale.set(sc, sc, 1);
      (cutFlashRef.current.material as THREE.SpriteMaterial).opacity = burstWindow * 0.85;
    }
  });

  return (
    <group position={CAKE_TABLE_POS}>
      {/* Floor-length romantic draped midnight-velvet tablecloth */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.84, 0.94, 0.84, 32]} />
        <meshStandardMaterial color="#1D1A38" roughness={0.78} metalness={0.08} />
      </mesh>
      {/* Cream-and-gold fitted top linen */}
      <mesh position={[0, 0.845, 0]} receiveShadow>
        <cylinderGeometry args={[0.87, 0.89, 0.04, 32]} />
        <meshStandardMaterial color="#FFF6EA" roughness={0.62} />
      </mesh>
      {/* Warm gold trim ribbon hugging tablecloth edge */}
      <mesh position={[0, 0.815, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.86, 0.018, 8, 40]} />
        <meshStandardMaterial color="#E6BD74" metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.93, 0.016, 8, 40]} />
        <meshStandardMaterial color="#E6BD74" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Ornate golden cake pedestal stand */}
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.36, 0.24, 0.1, 24]} />
        <meshStandardMaterial color="#E6BD74" metalness={0.84} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0.955, 0]}>
        <cylinderGeometry args={[0.42, 0.4, 0.025, 28]} />
        <meshStandardMaterial color="#FFF8EF" roughness={0.3} metalness={0.1} />
      </mesh>

      {/* TWO-TIER ROMANTIC NEW YEAR CAKE */}
      <group position={[0, 0.97, 0]}>
        {/* Bottom tier (cream buttercream frosting) */}
        <mesh position={[0, 0.13, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.26, 28]} />
          <meshStandardMaterial color="#FFF6ED" roughness={0.58} />
        </mesh>
        {/* Blush pink frosting ribbon around bottom tier */}
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.342, 0.022, 8, 32]} />
          <meshStandardMaterial color="#FF9EBC" roughness={0.48} />
        </mesh>
        <mesh position={[0, 0.255, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.335, 0.02, 8, 32]} />
          <meshStandardMaterial color="#FFD58A" roughness={0.38} metalness={0.45} />
        </mesh>

        {/* Top tier */}
        <mesh position={[0, 0.36, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.2, 24]} />
          <meshStandardMaterial color="#FFE8EF" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.455, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.215, 0.018, 8, 28]} />
          <meshStandardMaterial color="#FFF8EF" roughness={0.5} />
        </mesh>

        {/* Mini red & pink rose decorations ringing bottom cake edge */}
        {tableRoses.map((r, i) => (
          <mesh key={i} position={[r.x * 0.72, 0.27, r.z * 0.72]}>
            <sphereGeometry args={[0.036, 8, 8]} />
            <meshStandardMaterial color={r.color} roughness={0.5} />
          </mesh>
        ))}

        {/* Parting slice wedge (slides outward delicately on first cut!) */}
        <group ref={sliceRef}>
          <mesh position={[0, 0.135, 0.21]} rotation={[0, Math.PI, 0]}>
            <coneGeometry args={[0.11, 0.25, 3]} />
            <meshStandardMaterial color="#FFF0DE" roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.22, 0.24]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshStandardMaterial color="#D9294F" roughness={0.4} />
          </mesh>
        </group>

        {/* Glowing Cake Topper ("2026" -> "2027"!) */}
        <mesh position={[0, 0.63, 0]}>
          <planeGeometry args={[0.42, 0.21]} />
          <meshBasicMaterial map={topperTex} transparent side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        <mesh position={[-0.08, 0.51, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.12, 6]} />
          <meshStandardMaterial color="#E6BD74" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0.08, 0.51, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.12, 6]} />
          <meshStandardMaterial color="#E6BD74" metalness={0.85} roughness={0.2} />
        </mesh>

        {/* 4 glowing cake candles */}
        {[-0.14, -0.05, 0.05, 0.14].map((x, i) => (
          <group key={i} position={[x, 0.48, 0.12 - Math.abs(x) * 0.2]}>
            <mesh>
              <cylinderGeometry args={[0.011, 0.011, 0.11, 6]} />
              <meshStandardMaterial color="#FFF4D8" roughness={0.4} />
            </mesh>
            <mesh
              ref={(el) => (flameRefs.current[i] = el)}
              position={[0, 0.075, 0]}
            >
              <sphereGeometry args={[0.018, 8, 8]} />
              <meshBasicMaterial color="#FFE496" toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Two tall romantic candlesticks on left & right of table */}
      {[-0.6, 0.6].map((x, i) => (
        <group key={i} position={[x, 0.87, -0.08]}>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.04, 0.075, 0.12, 10]} />
            <meshStandardMaterial color="#E6BD74" metalness={0.85} roughness={0.24} />
          </mesh>
          <mesh position={[0, 0.19, 0]}>
            <cylinderGeometry args={[0.02, 0.022, 0.18, 8]} />
            <meshStandardMaterial color="#FFF7E6" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.31, 0]}>
            <sphereGeometry args={[0.026, 8, 8]} />
            <meshBasicMaterial color="#FFE8A6" toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Two sparkling crystal glasses */}
      {[-0.48, 0.48].map((x, i) => (
        <group key={i} position={[x, 0.87, 0.28]}>
          <mesh position={[0, 0.01, 0]}>
            <cylinderGeometry args={[0.04, 0.045, 0.015, 10]} />
            <meshStandardMaterial color="#DCEBFF" roughness={0.1} metalness={0.2} transparent opacity={0.78} />
          </mesh>
          <mesh position={[0, 0.075, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.12, 6]} />
            <meshStandardMaterial color="#DCEBFF" roughness={0.1} transparent opacity={0.78} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.036, 0.018, 0.09, 10]} />
            <meshStandardMaterial color="#FFE9B5" roughness={0.12} transparent opacity={0.72} />
          </mesh>
        </group>
      ))}

      {/* Animated gleaming golden cake knife (lowers right into the first cut!) */}
      <group ref={knifeRef} position={[0.02, 1.42, 0.24]} visible={false}>
        {/* Blade */}
        <mesh position={[0, 0, -0.14]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[0.32, 0.042, 0.008]} />
          <meshStandardMaterial color="#F2F6FC" metalness={0.95} roughness={0.15} />
        </mesh>
        {/* Gold handle */}
        <mesh position={[0, 0, 0.12]}>
          <capsuleGeometry args={[0.018, 0.18, 6, 8]} />
          <meshStandardMaterial color="#E6BD74" metalness={0.88} roughness={0.22} />
        </mesh>
      </group>

      {/* Dramatic golden flash burst at the exact instant of the first cut */}
      <sprite ref={cutFlashRef} position={[0, 1.18, 0.16]} scale={[0.5, 0.5, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#FFE394"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Soft warm pool lighting directly illuminating the cake & couple's happy faces */}
      <pointLight position={[0, 1.9, 0.65]} color="#FFD696" intensity={10} distance={7.5} decay={1.8} />
    </group>
  );
}
