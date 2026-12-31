import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { EffectComposer, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { PerformanceMonitor, Environment, Lightformer, useProgress } from '@react-three/drei';
import { SkyAndAtmosphere } from './SkyAndAtmosphere';
import { GroundAndPaths } from './GroundAndPaths';
import { FloralBeds } from './FloralBeds';
import { StreetLamps } from './StreetLamps';
import { FloralArches } from './FloralArches';
import { PondsAndBridges } from './PondsAndBridges';
import { TreesAndFoliage } from './TreesAndFoliage';
import { CoupleCharacters } from './CoupleCharacters';
import { MemoryFrames } from './MemoryFrames';
import { SpecialBench } from './SpecialBench';
import { FloralYearSculpture } from './FloralYearSculpture';
import { GardenBanner } from './GardenBanner';
import { CakeTable2026 } from './CakeTable2026';
import { ParticlesAndFireworks } from './ParticlesAndFireworks';
import { CameraController } from './CameraController';
import { PhysicsColliders } from './PhysicsColliders';
import { useGameStore } from '../../store/useGameStore';

function ProgressBridge() {
  const { progress } = useProgress();
  const setLoadedProgress = useGameStore((s) => s.setLoadedProgress);
  const setSceneReady = useGameStore((s) => s.setSceneReady);

  useEffect(() => {
    setLoadedProgress(Math.max(15, Math.round(progress)));
  }, [progress, setLoadedProgress]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setLoadedProgress(100);
      setSceneReady(true);
    }, 650);
    return () => window.clearTimeout(id);
  }, [setLoadedProgress, setSceneReady]);

  return null;
}

function SceneContents({ highQuality }: { highQuality: boolean }) {
  const phase = useGameStore((s) => s.phase);
  const yearMorphed = useGameStore((s) => s.yearMorphed);
  const countdownValue = useGameStore((s) => s.countdownValue);
  const cakeBurstDone = useGameStore((s) => s.cakeBurstDone);
  const storyBeat = useGameStore((s) => s.storyBeat);

  const isDimmed =
    (phase === 'countdown' && countdownValue !== null && countdownValue > 0) ||
    (phase === 'story' && (storyBeat === 'rejected' || storyBeat === 'siteError'));
  const isFinale = phase === 'finale' || cakeBurstDone || (phase === 'countdown' && yearMorphed);

  return (
    <>
      <color attach="background" args={['#080D24']} />
      <fog attach="fog" args={[isFinale ? '#171C3A' : '#0B1433', 20, 62]} />

      {/* Balanced soft moonlight + romantic warm garden bounce */}
      <ambientLight
        intensity={isDimmed ? 0.14 : isFinale ? 0.42 : 0.34}
        color={isFinale ? '#FFE0C2' : '#9EB6EB'}
      />
      <hemisphereLight
        args={[isFinale ? '#FFDDA8' : '#7E9CE0', '#1E3524', isDimmed ? 0.25 : 0.58]}
      />
      {/* Directional moonlight casting gentle shadows */}
      <directionalLight
        position={[-18, 24, -26]}
        intensity={isDimmed ? 0.45 : isFinale ? 1.55 : 1.15}
        color={isFinale ? '#FFE2B8' : '#BBD4FF'}
        castShadow={highQuality}
        shadow-mapSize={[highQuality ? 2048 : 1024, highQuality ? 2048 : 1024]}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-camera-near={2}
        shadow-camera-far={75}
        shadow-bias={-0.0005}
      />

      {/* Soft warm frontal rim fill so characters & flowers read richly against midnight blue */}
      <directionalLight
        position={[14, 12, 22]}
        intensity={isDimmed ? 0.18 : isFinale ? 0.85 : 0.52}
        color="#FFD8A8"
      />

      {/* Subtle procedural environment reflections for metal lamps, gold frames & ring */}
      <Environment resolution={128} frames={1}>
        <Lightformer form="ring" intensity={0.8} color="#9EB6EB" position={[0, 10, 0]} rotation={[Math.PI / 2, 0, 0]} scale={20} />
        <Lightformer form="circle" intensity={1.4} color="#FFD58A" position={[0, 4, 8]} scale={8} />
      </Environment>

      <SkyAndAtmosphere starCount={highQuality ? 3200 : 1400} finaleBoost={isFinale} />
      <GroundAndPaths highQuality={highQuality} />
      <PondsAndBridges />
      <FloralBeds highQuality={highQuality} />
      <FloralArches />
      <StreetLamps dimmed={isDimmed} finale={isFinale} />
      <TreesAndFoliage />
      <SpecialBench />
      <GardenBanner />
      <CakeTable2026 />
      <MemoryFrames />
      <FloralYearSculpture highQuality={highQuality} />
      <ParticlesAndFireworks highQuality={highQuality} />
      <CoupleCharacters />

      <Physics gravity={[0, -9.81, 0]}>
        <PhysicsColliders />
      </Physics>

      <CameraController />

      {/* Selective romantic bloom (only fairy lights, lanterns, stars & fireworks glow softly — flowers stay crisp!) */}
      <EffectComposer multisampling={highQuality ? 4 : 0}>
        <Bloom
          mipmapBlur
          luminanceThreshold={1.12}
          intensity={isFinale ? 0.62 : 0.44}
          radius={0.62}
        />
        <Vignette eskil={false} offset={0.3} darkness={0.44} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>

      <ProgressBridge />
    </>
  );
}

export function GardenExperience() {
  const quality = useGameStore((s) => s.quality);
  const highQuality = quality === 'high';
  const [dpr, setDpr] = useState<[number, number] | number>(highQuality ? [1, 1.85] : [1, 1.25]);

  useEffect(() => {
    setDpr(highQuality ? [1, 1.85] : [1, 1.25]);
  }, [highQuality]);

  return (
    <div className="fixed inset-0 w-full max-w-[100vw] h-[100dvh] overflow-hidden touch-none">
      <Canvas
        shadows="percentage"
        dpr={dpr}
        camera={{ position: [0, 3.1, 26.8], fov: 46, near: 0.1, far: 220 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          alpha: false,
        }}
      >
        <PerformanceMonitor
          onDecline={() => setDpr(1)}
          onIncline={() => setDpr(highQuality ? [1, 1.85] : [1, 1.25])}
        />
        <Suspense fallback={null}>
          <SceneContents highQuality={highQuality} />
        </Suspense>
      </Canvas>
    </div>
  );
}
