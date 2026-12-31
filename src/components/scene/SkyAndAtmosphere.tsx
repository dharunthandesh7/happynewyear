import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getGlowTexture } from '../../utils/proceduralTextures';

interface Props {
  starCount?: number;
  finaleBoost?: boolean;
}

export function SkyAndAtmosphere({ starCount = 3200 }: Props) {
  const starMatRef = useRef<THREE.ShaderMaterial>(null);

  const skyMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color('#040717') },
        uMid: { value: new THREE.Color('#0A1334') },
        uHorizon: { value: new THREE.Color('#1B2A5A') },
        uMoonDir: { value: new THREE.Vector3(-0.34, 0.42, -0.84).normalize() },
        uMoonColor: { value: new THREE.Color('#9DB9F5') },
        uWarmGlow: { value: new THREE.Color('#3B2742') },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uMoonDir;
        uniform vec3 uMoonColor;
        uniform vec3 uWarmGlow;
        varying vec3 vWorldDir;
        void main() {
          vec3 d = normalize(vWorldDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
          col = mix(col, uTop, smoothstep(0.24, 0.85, h));

          // Soft romantic blush/amber horizon bounce from garden lamps
          float lowBand = exp(-abs(d.y - 0.02) * 11.0);
          col = mix(col, uWarmGlow, lowBand * 0.28);

          // Soft moonlight atmospheric scatter around the moon
          float mDot = max(dot(d, uMoonDir), 0.0);
          col += uMoonColor * pow(mDot, 12.0) * 0.16;
          col += vec3(0.85, 0.91, 1.0) * pow(mDot, 120.0) * 0.28;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []);

  const { starGeo, starMat } = useMemo(() => {
    const positions = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    const phases = new Float32Array(starCount);
    const colors = new Float32Array(starCount * 3);

    const palette = [
      new THREE.Color('#FFF8EF'),
      new THREE.Color('#FFDDA8'),
      new THREE.Color('#BFD6FF'),
      new THREE.Color('#FFD2E2'),
    ];

    for (let i = 0; i < starCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(0.08 + v * 0.92); // upper hemisphere
      const r = 72 + Math.random() * 28;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      sizes[i] = 1.0 + Math.pow(Math.random(), 3.2) * 3.0;
      phases[i] = Math.random() * Math.PI * 2;
      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aPhase;
        attribute vec3 aColor;
        uniform float uTime;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vColor = aColor;
          vTwinkle = 0.48 + 0.52 * sin(uTime * (1.3 + mod(aPhase, 2.6)) + aPhase * 6.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * (130.0 / max(-mv.z, 1.0)) * (0.85 + 0.25 * vTwinkle), 1.1, 4.8);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          float alpha = smoothstep(0.5, 0.04, d) * vTwinkle;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(vColor * (1.25 + 0.4 * vTwinkle), alpha);
        }
      `,
    });

    return { starGeo: geo, starMat: mat };
  }, [starCount]);

  const moonHaloTex = useMemo(() => getGlowTexture('#DCE7FF', 'rgba(130,170,255,0.28)'), []);

  useFrame((state) => {
    if (starMatRef.current) {
      starMatRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  // Crescent/full glowing moon position matching directional moonlight
  const moonPos: [number, number, number] = [-26, 30, -60];

  return (
    <group>
      {/* Gradient midnight dome */}
      <mesh material={skyMaterial} scale={125}>
        <sphereGeometry args={[1, 32, 24]} />
      </mesh>

      {/* Thousands of twinkling stars */}
      <points geometry={starGeo}>
        <primitive object={starMat} ref={starMatRef} attach="material" />
      </points>

      {/* Soft glowing full moon (fog={false} so distant moon stays radiant pearl white!) */}
      <group position={moonPos}>
        <mesh>
          <sphereGeometry args={[3.2, 32, 32]} />
          <meshBasicMaterial color="#F2F6FF" toneMapped={false} fog={false} />
        </mesh>
        <sprite scale={[24, 24, 1]}>
          <spriteMaterial
            map={moonHaloTex}
            transparent
            opacity={0.48}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </sprite>
      </group>
    </group>
  );
}
