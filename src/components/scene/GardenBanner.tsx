import { useMemo } from 'react';
import * as THREE from 'three';
import { loveConfig } from '../../config/loveConfig';
import { BANNER_POS, BANNER_ROT_Y } from '../../utils/gardenLayout';
import { getGlowTexture, getWoodTexture } from '../../utils/proceduralTextures';

/**
 * Ornate romantic floral garden banner stand displayed along the promenade.
 * The couple walks autonomously to admire this banner before continuing to the 2026 cake table.
 */
export function GardenBanner() {
  const woodTex = useMemo(() => getWoodTexture(), []);
  const glowTex = useMemo(() => getGlowTexture('#FFE8B0', 'rgba(255,205,120,0.28)'), []);

  const bannerTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Deep velvet midnight-to-burgundy silk backdrop
    const bg = ctx.createLinearGradient(0, 0, 1024, 512);
    bg.addColorStop(0, '#1B1734');
    bg.addColorStop(0.5, '#2A1935');
    bg.addColorStop(1, '#1A1B38');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle soft radial warm shimmer in center
    const rg = ctx.createRadialGradient(512, 240, 30, 512, 256, 460);
    rg.addColorStop(0, 'rgba(255, 213, 138, 0.22)');
    rg.addColorStop(0.6, 'rgba(255, 172, 197, 0.08)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 1024, 512);

    // Double golden filigree border
    ctx.strokeStyle = '#E6BD74';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, 976, 464);
    ctx.strokeStyle = 'rgba(255, 224, 158, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(38, 38, 948, 436);

    // Top tiny names flourish
    ctx.fillStyle = '#FFD58A';
    ctx.font = '500 28px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${loveConfig.boyName.toUpperCase()}  ♡  ${loveConfig.girlName.toUpperCase()}`,
      512,
      108,
    );

    // Main serif title
    ctx.fillStyle = '#FFF8EF';
    ctx.font = 'italic 600 76px "Playfair Display", Georgia, serif';
    ctx.shadowColor = 'rgba(255, 213, 138, 0.45)';
    ctx.shadowBlur = 16;
    ctx.fillText(loveConfig.bannerTitle, 512, 218);
    ctx.shadowBlur = 0;

    // Divider line with heart
    ctx.strokeStyle = 'rgba(255, 213, 138, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(260, 268);
    ctx.lineTo(476, 268);
    ctx.moveTo(548, 268);
    ctx.lineTo(764, 268);
    ctx.stroke();
    ctx.fillStyle = '#FFACC5';
    ctx.font = '32px Georgia, serif';
    ctx.fillText('♡', 512, 279);

    // Heartfelt banner message
    ctx.fillStyle = '#FFECC8';
    ctx.font = 'italic 400 46px "Cormorant Garamond", Georgia, serif';
    const lines = loveConfig.bannerMessage.split('\n');
    lines.forEach((line, i) => {
      ctx.fillText(line, 512, 348 + i * 58);
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);

  const garlandRoses = useMemo(() => {
    const colors = ['#D9294F', '#FF8FB1', '#FFF6EC', '#FFACC5', '#FFBA99'];
    const items: { pos: [number, number, number]; color: string; s: number }[] = [];
    for (let i = 0; i < 15; i++) {
      const t = i / 14;
      items.push({
        pos: [-1.12 + t * 2.24, 2.38 + Math.sin(t * Math.PI) * 0.14, 0.08],
        color: colors[i % colors.length],
        s: 0.068 + (i % 3) * 0.014,
      });
    }
    return items;
  }, []);

  const fairyBulbs = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      pts.push([-1.06 + t * 2.12, 2.42 + Math.sin(t * Math.PI) * 0.16, 0.12]);
    }
    return pts;
  }, []);

  return (
    <group position={BANNER_POS} rotation={[0, BANNER_ROT_Y, 0]}>
      {/* Two tall sculpted dark-wood & brass banner posts */}
      {[-1.12, 1.12].map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          <mesh position={[0, 1.24, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.062, 2.48, 10]} />
            <meshStandardMaterial map={woodTex} color="#3B251B" roughness={0.65} />
          </mesh>
          <mesh position={[0, 2.52, 0]}>
            <sphereGeometry args={[0.085, 12, 12]} />
            <meshStandardMaterial color="#E6BD74" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.14, 0.18, 0.16, 12]} />
            <meshStandardMaterial color="#1C1E28" roughness={0.45} metalness={0.75} />
          </mesh>
        </group>
      ))}

      {/* Top crossbar */}
      <mesh position={[0, 2.34, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.036, 0.036, 2.38, 10]} />
        <meshStandardMaterial color="#D9B06B" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* Bottom stabilizer bar */}
      <mesh position={[0, 1.14, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.024, 0.024, 2.26, 10]} />
        <meshStandardMaterial color="#D9B06B" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Velvet glowing banner cloth (double-sided for clean viewing from any angle) */}
      <mesh position={[0, 1.74, 0.02]}>
        <planeGeometry args={[2.18, 1.1]} />
        <meshStandardMaterial
          map={bannerTexture}
          emissiveMap={bannerTexture}
          emissive="#FFF1D6"
          emissiveIntensity={0.72}
          roughness={0.55}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Rose garland crowning the banner */}
      {garlandRoses.map((r, i) => (
        <group key={i} position={r.pos}>
          <mesh>
            <sphereGeometry args={[r.s, 10, 8]} />
            <meshStandardMaterial color={r.color} roughness={0.52} />
          </mesh>
          {i % 2 === 0 && (
            <mesh position={[0.05, -0.02, -0.02]} scale={[1.5, 0.35, 0.7]}>
              <sphereGeometry args={[0.055, 8, 6]} />
              <meshStandardMaterial color="#1E5230" roughness={0.85} />
            </mesh>
          )}
        </group>
      ))}

      {/* Warm twinkling fairy bulbs crowning the banner */}
      {fairyBulbs.map((bp, i) => (
        <mesh key={i} position={bp}>
          <sphereGeometry args={[0.032, 8, 8]} />
          <meshBasicMaterial color="#FFF0C6" toneMapped={false} />
        </mesh>
      ))}

      {/* Warm glow aura on the ground in front of the banner */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.038, 0.9]}>
        <planeGeometry args={[3.4, 2.6]} />
        <meshBasicMaterial
          map={glowTex}
          color="#FFD58A"
          transparent
          opacity={0.2}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}
