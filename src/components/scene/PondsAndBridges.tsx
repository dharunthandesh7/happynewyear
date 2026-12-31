import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { BRIDGE_SPOTS, PONDS } from '../../utils/gardenLayout';
import { getWoodTexture } from '../../utils/proceduralTextures';

export function PondsAndBridges() {
  const waterMatRef = useRef<THREE.ShaderMaterial>(null);
  const woodTex = useMemo(() => getWoodTexture(), []);

  const waterShader = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color('#091633') },
        uShallow: { value: new THREE.Color('#132B52') },
        uMoonColor: { value: new THREE.Color('#BBD4FF') },
        uWarmReflect: { value: new THREE.Color('#FFD58A') },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec3 p = position;
          float wave = sin(p.x * 2.1 + uTime * 1.3) * 0.014 + cos(p.y * 2.4 - uTime * 1.05) * 0.012;
          p.z += wave;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uDeep;
        uniform vec3 uShallow;
        uniform vec3 uMoonColor;
        uniform vec3 uWarmReflect;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        float ripple(vec2 uv, float t) {
          float r1 = sin(uv.x * 18.0 + t * 1.6) * cos(uv.y * 16.0 - t * 1.2);
          float r2 = sin((uv.x + uv.y) * 24.0 - t * 1.9);
          return (r1 + r2) * 0.5;
        }

        void main() {
          vec2 c = vUv * 2.0 - 1.0;
          float edge = length(c);
          float r = ripple(vUv, uTime);

          vec3 col = mix(uDeep, uShallow, smoothstep(0.0, 0.95, edge));

          // Moonlight specular shimmer
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          vec3 norm = normalize(vec3(r * 0.09, 1.0, r * 0.07));
          vec3 moonDir = normalize(vec3(-0.34, 0.42, -0.84));
          vec3 halfV = normalize(moonDir + viewDir);
          float spec = pow(max(dot(norm, halfV), 0.0), 42.0);
          col += uMoonColor * spec * 0.85;

          // Warm golden fairy-light reflection speckles dancing on water
          float goldWave = pow(max(0.0, sin(vWorldPos.x * 3.1 + uTime * 1.4) * sin(vWorldPos.z * 2.9 - uTime * 1.1)), 6.0);
          col += uWarmReflect * goldWave * 0.36;

          // Soft rose glow reflection from distant center
          float warmEdge = pow(max(0.0, 1.0 - edge), 1.4);
          col += vec3(0.18, 0.14, 0.12) * warmEdge * (0.4 + 0.25 * r);

          float alpha = smoothstep(1.02, 0.84, edge) * 0.9;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }, []);

  useFrame((state) => {
    if (waterMatRef.current) {
      waterMatRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  // Lily pads & lotus blooms for each pond
  const lilies = useMemo(() => {
    const items: { x: number; z: number; scale: number; rot: number; hasFlower: boolean; color: string }[] = [];
    const flowerColors = ['#FFD8E4', '#FFF6EF', '#FFACC5'];
    PONDS.forEach((p, pi) => {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + pi * 1.2 + Math.sin(i * 4.1) * 0.2;
        const rr = 0.38 + ((i * 31) % 100) / 220;
        const lx = Math.cos(a) * p.rx * rr;
        const lz = Math.sin(a) * p.rz * rr;
        const c = Math.cos(p.rotation || 0);
        const s = Math.sin(p.rotation || 0);
        items.push({
          x: p.center[0] + lx * c - lz * s,
          z: p.center[1] + lx * s + lz * c,
          scale: 0.24 + ((i * 19) % 100) / 400,
          rot: i * 1.7,
          hasFlower: i % 3 === 0,
          color: flowerColors[i % flowerColors.length],
        });
      }
    });
    return items;
  }, []);

  return (
    <group>
      {PONDS.map((p, idx) => (
        <group
          key={idx}
          position={[p.center[0], 0.01, p.center[1]]}
          rotation={[0, -(p.rotation || 0), 0]}
        >
          {/* Dark pond bed */}
          <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, 0]}>
            <circleGeometry args={[1, 40]} />
            <meshStandardMaterial color="#060E20" roughness={1} />
          </mesh>

          {/* Animated shimmering pond water surface */}
          <mesh
            rotation-x={-Math.PI / 2}
            position={[0, 0.03, 0]}
            scale={[p.rx, p.rz, 1]}
          >
            <circleGeometry args={[1, 48]} />
            <primitive object={waterShader} ref={idx === 0 ? waterMatRef : undefined} attach="material" />
          </mesh>

          {/* Decorative rounded stones ringing the pond edge */}
          {Array.from({ length: 28 }, (_, i) => {
            const a = (i / 28) * Math.PI * 2;
            const rx = p.rx + 0.05 + Math.sin(i * 3.1) * 0.14;
            const rz = p.rz + 0.05 + Math.cos(i * 2.7) * 0.14;
            const sx = 0.42 + ((i * 17) % 10) * 0.035;
            const sz = 0.34 + ((i * 23) % 10) * 0.03;
            const sy = 0.14 + ((i * 11) % 6) * 0.025;
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * rx, sy * 0.35, Math.sin(a) * rz]}
                rotation={[0, a + i * 0.4, 0]}
                scale={[sx, sy, sz]}
                receiveShadow
                castShadow
              >
                <dodecahedronGeometry args={[0.9, 1]} />
                <meshStandardMaterial
                  color={i % 2 === 0 ? '#656260' : '#4E544C'}
                  roughness={0.88}
                />
              </mesh>
            );
          })}
        </group>
      ))}

      {/* Lily pads & delicate lotus blossoms floating on water */}
      {lilies.map((l, i) => (
        <group key={i} position={[l.x, 0.048, l.z]} rotation={[0, l.rot, 0]} scale={l.scale}>
          <mesh rotation-x={-Math.PI / 2}>
            <circleGeometry args={[1, 18, 0.25, Math.PI * 1.85]} />
            <meshStandardMaterial color="#275D38" roughness={0.62} />
          </mesh>
          {l.hasFlower && (
            <group position={[0, 0.08, 0]}>
              {[0, 1, 2, 3, 4, 5].map((pi) => {
                const pa = (pi / 6) * Math.PI * 2;
                return (
                  <mesh
                    key={pi}
                    position={[Math.cos(pa) * 0.22, 0.08, Math.sin(pa) * 0.22]}
                    rotation={[Math.sin(pa) * 0.55, -pa, -Math.cos(pa) * 0.55]}
                  >
                    <coneGeometry args={[0.14, 0.36, 5]} />
                    <meshStandardMaterial
                      color={l.color}
                      emissive={l.color}
                      emissiveIntensity={0.22}
                      roughness={0.45}
                    />
                  </mesh>
                );
              })}
              <mesh position={[0, 0.14, 0]}>
                <sphereGeometry args={[0.11, 8, 8]} />
                <meshStandardMaterial color="#FFD58A" emissive="#FFD58A" emissiveIntensity={0.5} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* Arched wooden bridge spanning the west pond */}
      {BRIDGE_SPOTS.map((b, idx) => (
        <WoodenArchBridge
          key={idx}
          position={b.position}
          rotationY={b.rotationY}
          length={b.length}
          width={b.width}
          woodTex={woodTex}
        />
      ))}
    </group>
  );
}

function WoodenArchBridge({
  position,
  rotationY,
  length,
  width,
  woodTex,
}: {
  position: [number, number, number];
  rotationY: number;
  length: number;
  width: number;
  woodTex: THREE.CanvasTexture;
}) {
  const planks = 26;
  const posts = 7;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Curved bridge planks */}
      {Array.from({ length: planks }, (_, i) => {
        const t = (i / (planks - 1)) * 2 - 1; // -1..1
        const z = t * (length / 2);
        const y = 0.12 + (1 - t * t) * 0.88;
        const slope = Math.atan(-2 * t * 0.88 / (length / 2));
        return (
          <mesh
            key={i}
            position={[0, y, z]}
            rotation={[slope, 0, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[width, 0.08, (length / planks) * 0.86]} />
            <meshStandardMaterial map={woodTex} color="#8B5A3C" roughness={0.78} />
          </mesh>
        );
      })}

      {/* Left and right arch posts + railings */}
      {[-1, 1].map((side) => {
        const sx = side * (width / 2 - 0.08);
        return (
          <group key={side}>
            {Array.from({ length: posts }, (_, i) => {
              const t = (i / (posts - 1)) * 2 - 1;
              const z = t * (length / 2 - 0.25);
              const y = 0.12 + (1 - t * t) * 0.88;
              return (
                <group key={i} position={[sx, y, z]}>
                  <mesh position={[0, 0.48, 0]} castShadow>
                    <boxGeometry args={[0.11, 0.96, 0.11]} />
                    <meshStandardMaterial map={woodTex} color="#6E442C" roughness={0.74} />
                  </mesh>
                  {/* Tiny warm lantern post cap on center & ends */}
                  {(i === 0 || i === 3 || i === posts - 1) && (
                    <mesh position={[0, 1.01, 0]}>
                      <sphereGeometry args={[0.075, 10, 10]} />
                      <meshStandardMaterial
                        color="#FFF2D6"
                        emissive="#FFD58A"
                        emissiveIntensity={2.1}
                        toneMapped={false}
                      />
                    </mesh>
                  )}
                </group>
              );
            })}
            {/* Curved top handrail */}
            {Array.from({ length: posts - 1 }, (_, i) => {
              const t0 = (i / (posts - 1)) * 2 - 1;
              const t1 = ((i + 1) / (posts - 1)) * 2 - 1;
              const z0 = t0 * (length / 2 - 0.25);
              const z1 = t1 * (length / 2 - 0.25);
              const y0 = 0.12 + (1 - t0 * t0) * 0.88 + 0.86;
              const y1 = 0.12 + (1 - t1 * t1) * 0.88 + 0.86;
              const dz = z1 - z0;
              const dy = y1 - y0;
              const segLen = Math.hypot(dz, dy);
              return (
                <mesh
                  key={i}
                  position={[sx, (y0 + y1) / 2, (z0 + z1) / 2]}
                  rotation={[-Math.atan2(dy, dz), 0, 0]}
                  castShadow
                >
                  <boxGeometry args={[0.085, 0.07, segLen + 0.05]} />
                  <meshStandardMaterial map={woodTex} color="#7A4C30" roughness={0.72} />
                </mesh>
              );
            })}
          </group>
        );
      })}
    </group>
  );
}
