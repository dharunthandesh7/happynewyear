import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ARCH_SPOTS } from '../../utils/gardenLayout';

export function FloralArches() {
  const roseRef = useRef<THREE.InstancedMesh>(null);
  const leafRef = useRef<THREE.InstancedMesh>(null);
  const bulbRef = useRef<THREE.InstancedMesh>(null);

  // Sculpted delicate cupped rose blossom geometry (no blocky dodecahedrons!)
  const roseGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 10, 8);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const a = Math.atan2(z, x);
      const petal = 1 + 0.16 * Math.sin(a * 5.0);
      p.setXYZ(i, x * petal, y * 0.72, z * petal);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  // Delicate pointed teardrop botanical leaf geometry
  const leafGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 8, 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const taper = 1 - Math.abs(z) * 0.48;
      p.setXYZ(i, x * taper * 0.78, y * 0.16, z * 1.45);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const { roses, leaves, bulbs } = useMemo(() => {
    const roseArr: { pos: THREE.Vector3; scale: number; color: string }[] = [];
    const leafArr: { pos: THREE.Vector3; rot: THREE.Euler; scale: number }[] = [];
    const bulbArr: THREE.Vector3[] = [];
    const palette = ['#D9294F', '#FF8FB1', '#FFF5EA', '#FFACC5', '#F7B7A3', '#E84D70'];

    ARCH_SPOTS.forEach((arch, ai) => {
      const sc = arch.scale || 1;
      const radius = 2.55 * sc;
      const pillarH = 2.15 * sc;
      const cos = Math.cos(arch.rotationY);
      const sin = Math.sin(arch.rotationY);
      const toWorld = (lx: number, ly: number, lz: number) =>
        new THREE.Vector3(
          arch.position[0] + lx * cos + lz * sin,
          arch.position[1] + ly,
          arch.position[2] - lx * sin + lz * cos,
        );

      const totalSteps = arch.isHero ? 74 : 48;
      for (let i = 0; i <= totalSteps; i++) {
        const t = i / totalSteps;
        let lx = 0;
        let ly = 0;
        if (t < 0.24) {
          lx = -radius;
          ly = (t / 0.24) * pillarH;
        } else if (t > 0.76) {
          lx = radius;
          ly = ((1 - t) / 0.24) * pillarH;
        } else {
          const u = (t - 0.24) / 0.52;
          const ang = Math.PI - u * Math.PI;
          lx = Math.cos(ang) * radius;
          ly = pillarH + Math.sin(ang) * radius * 0.92;
        }

        const clusterRoses = arch.isHero ? 6 : 4;
        for (let r = 0; r < clusterRoses; r++) {
          const ox = Math.sin(i * 11.3 + r * 4.7 + ai * 9) * 0.28 * sc;
          const oy = Math.cos(i * 7.1 + r * 3.3 + ai) * 0.22 * sc;
          const oz = Math.sin(i * 5.9 + r * 8.1) * 0.36 * sc;
          roseArr.push({
            pos: toWorld(lx + ox, ly + oy, oz),
            scale: (0.058 + Math.abs(Math.sin(i * 3.7 + r)) * 0.048) * sc,
            color: palette[(i + r + ai) % palette.length],
          });
        }

        for (let l = 0; l < 6; l++) {
          const ox = Math.sin(i * 17.3 + l * 6.7 + ai) * 0.34 * sc;
          const oy = Math.cos(i * 13.1 + l * 5.3 + ai) * 0.26 * sc;
          const oz = Math.sin(i * 9.9 + l * 2.1) * 0.4 * sc;
          leafArr.push({
            pos: toWorld(lx + ox, ly + oy, oz),
            rot: new THREE.Euler(i * 0.8 + l, l * 1.4, i * 0.5),
            scale: (0.095 + ((i * 7 + l * 3) % 10) * 0.008) * sc,
          });
        }

        if (i % 2 === 0) {
          bulbArr.push(
            toWorld(
              lx + Math.sin(i * 3.2) * 0.22 * sc,
              ly + Math.cos(i * 2.3) * 0.14 * sc,
              (i % 4 === 0 ? 0.32 : -0.32) * sc,
            ),
          );
        }
      }
    });

    return { roses: roseArr, leaves: leafArr, bulbs: bulbArr };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    if (roseRef.current) {
      roses.forEach((r, i) => {
        dummy.position.copy(r.pos);
        dummy.rotation.set(i * 0.7, i * 1.1, i * 0.4);
        dummy.scale.set(r.scale, r.scale * 0.85, r.scale);
        dummy.updateMatrix();
        roseRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(r.color);
        roseRef.current!.setColorAt(i, color);
      });
      roseRef.current.instanceMatrix.needsUpdate = true;
      if (roseRef.current.instanceColor) roseRef.current.instanceColor.needsUpdate = true;
    }

    if (leafRef.current) {
      leaves.forEach((l, i) => {
        dummy.position.copy(l.pos);
        dummy.rotation.copy(l.rot);
        dummy.scale.set(l.scale, l.scale * 0.4, l.scale * 1.5);
        dummy.updateMatrix();
        leafRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(i % 2 === 0 ? '#1E4C2E' : '#2E693F');
        leafRef.current!.setColorAt(i, color);
      });
      leafRef.current.instanceMatrix.needsUpdate = true;
      if (leafRef.current.instanceColor) leafRef.current.instanceColor.needsUpdate = true;
    }

    if (bulbRef.current) {
      bulbs.forEach((p, i) => {
        dummy.position.copy(p);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        bulbRef.current!.setMatrixAt(i, dummy.matrix);
      });
      bulbRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [roses, leaves, bulbs]);

  return (
    <group>
      {/* Wrought-iron structural arches */}
      {ARCH_SPOTS.map((arch, idx) => {
        const sc = arch.scale || 1;
        const radius = 2.55 * sc;
        const pillarH = 2.15 * sc;
        return (
          <group key={idx} position={arch.position} rotation={[0, arch.rotationY, 0]}>
            {[-radius, radius].map((x, si) => (
              <group key={si}>
                {[-0.28 * sc, 0.28 * sc].map((z, zi) => (
                  <mesh key={zi} position={[x, pillarH / 2, z]} castShadow>
                    <cylinderGeometry args={[0.048 * sc, 0.058 * sc, pillarH, 8]} />
                    <meshStandardMaterial color="#1A1D26" roughness={0.48} metalness={0.8} />
                  </mesh>
                ))}
                {/* Horizontal ladder rungs */}
                {[0.5, 1.0, 1.5, 2.0].map((rh, ri) => (
                  <mesh key={ri} position={[x, rh * sc, 0]}>
                    <boxGeometry args={[0.04 * sc, 0.04 * sc, 0.56 * sc]} />
                    <meshStandardMaterial color="#1E212B" roughness={0.45} metalness={0.8} />
                  </mesh>
                ))}
              </group>
            ))}

            {/* Curved arch double ribs */}
            {[-0.28 * sc, 0.28 * sc].map((z, zi) => (
              <mesh
                key={zi}
                position={[0, pillarH, z]}
                scale={[1, 0.92, 1]}
                castShadow
              >
                <torusGeometry args={[radius, 0.048 * sc, 8, 36, Math.PI]} />
                <meshStandardMaterial color="#1A1D26" roughness={0.46} metalness={0.82} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Instanced delicate climbing rose blossoms */}
      <instancedMesh ref={roseRef} args={[roseGeo, undefined, roses.length]}>
        <meshStandardMaterial roughness={0.55} metalness={0.03} emissive="#2B0E18" emissiveIntensity={0.22} />
      </instancedMesh>

      {/* Instanced sculpted dark green botanical leaves */}
      <instancedMesh ref={leafRef} args={[leafGeo, undefined, leaves.length]}>
        <meshStandardMaterial roughness={0.82} emissive="#0D2618" emissiveIntensity={0.18} />
      </instancedMesh>

      {/* Warm fairy lights twinkling inside every floral arch */}
      <instancedMesh ref={bulbRef} args={[undefined, undefined, bulbs.length]}>
        <sphereGeometry args={[0.044, 8, 8]} />
        <meshBasicMaterial color="#FFF0C6" toneMapped={false} />
      </instancedMesh>

      {/* Soft warm frontal glow so hero entrance arch roses sparkle richly instead of dark silhouettes */}
      <pointLight position={[0, 3.8, 23.6]} color="#FFD6A0" intensity={12} distance={10} decay={1.8} />
    </group>
  );
}
