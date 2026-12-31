import { RigidBody, CylinderCollider, CuboidCollider } from '@react-three/rapier';
import {
  CENTRAL_FLOWERBED_RADIUS,
  GARDEN_RADIUS,
  MEMORY_SPOTS,
  YEAR_SCULPTURE_POS,
} from '../../utils/gardenLayout';

/**
 * React Three Rapier static physics colliders synced with garden geometry.
 */
export function PhysicsColliders() {
  return (
    <group>
      {/* Solid ground plane */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[60, 0.5, 60]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Central circular flowerbed collider */}
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[0.8, CENTRAL_FLOWERBED_RADIUS]} position={[0, 0.8, 0]} />
      </RigidBody>

      {/* Giant 2026 / 2027 pedestal bank collider */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider
          args={[5.0, 1.0, 1.2]}
          position={[YEAR_SCULPTURE_POS[0], 1.0, YEAR_SCULPTURE_POS[2]]}
        />
      </RigidBody>

      {/* Memory frame colliders */}
      {MEMORY_SPOTS.map((m) => (
        <RigidBody key={m.id} type="fixed" colliders={false}>
          <CylinderCollider
            args={[1.1, 0.75]}
            position={[m.position[0], 1.1, m.position[2]]}
          />
        </RigidBody>
      ))}

      {/* Subtle invisible perimeter fence posts */}
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const r = GARDEN_RADIUS - 2.2;
        return (
          <RigidBody key={i} type="fixed" colliders={false}>
            <CuboidCollider
              args={[4.2, 1.2, 0.4]}
              position={[Math.cos(a) * r, 1.2, Math.sin(a) * r]}
              rotation={[0, -a + Math.PI / 2, 0]}
            />
          </RigidBody>
        );
      })}
    </group>
  );
}
