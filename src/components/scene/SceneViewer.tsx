'use client';

import { Suspense, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Grid, Environment, Html, Stars } from '@react-three/drei';
import { EngineParameters, PerformanceMetrics } from '@/types/engine';
import EngineAssembly from '@/components/engine/EngineAssembly';
import SceneErrorBoundary from './SceneErrorBoundary';

interface SceneViewerProps {
  params: EngineParameters;
  performance: PerformanceMetrics | null;
  showExhaust: boolean;
  wireframe?: boolean;
  exploding?: boolean;
  onExplosionComplete?: () => void;
}

function FPSCounter() {
  const ref = useRef<HTMLDivElement>(null);
  const frames = useRef(0);
  const lastTime = useRef(performance.now());

  useFrame(() => {
    frames.current++;
    const now = performance.now();
    if (now - lastTime.current >= 1000) {
      if (ref.current) ref.current.textContent = `${frames.current} FPS`;
      frames.current = 0;
      lastTime.current = now;
    }
  });

  return (
    <Html position={[-4, 3, 0]} style={{ pointerEvents: 'none' }}>
      <div ref={ref} className="text-[10px] font-mono text-gray-600 bg-transparent">-- FPS</div>
    </Html>
  );
}

function LoadingFallback() {
  return (
    <Html center>
      <div className="text-gray-400 bg-gray-900/80 px-4 py-2 rounded text-xs font-mono border border-gray-800">
        Initializing renderer...
      </div>
    </Html>
  );
}

export default function SceneViewer({
  params,
  performance: perf,
  showExhaust,
  wireframe,
  exploding,
  onExplosionComplete,
}: SceneViewerProps) {
  return (
    <SceneErrorBoundary>
      <Canvas
        camera={{ position: [2, 1.5, 2], fov: 50 }}
        shadows
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        style={{ background: '#060612' }}
        onCreated={({ gl }) => {
          gl.toneMapping = 2; // ACESFilmic
          gl.toneMappingExposure = 1.0;
        }}
      >
        <Suspense fallback={<LoadingFallback />}>
          <ambientLight intensity={0.25} />
          <directionalLight
            position={[5, 8, 5]}
            intensity={1.0}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
          />
          <directionalLight position={[-3, 4, -3]} intensity={0.3} color="#8888cc" />
          <pointLight position={[0, -1, 0]} intensity={showExhaust ? 2 : 0} color="#ff6600" distance={5} />

          <Stars radius={50} depth={30} count={1500} factor={3} fade speed={0.5} />
          <Environment preset="night" />

          <EngineAssembly
            params={params}
            performance={perf}
            showExhaust={showExhaust}
            wireframe={wireframe}
            exploding={exploding}
            onExplosionComplete={onExplosionComplete}
          />

          <Grid
            args={[10, 10]}
            cellSize={0.2}
            cellThickness={0.5}
            cellColor="#111128"
            sectionSize={1}
            sectionThickness={1}
            sectionColor="#1a1a3a"
            fadeDistance={8}
            fadeStrength={1}
            followCamera={false}
            infiniteGrid
            position={[0, -0.5, 0]}
          />

          <FPSCounter />

          <OrbitControls
            makeDefault
            enableDamping
            dampingFactor={0.05}
            minDistance={0.5}
            maxDistance={10}
            target={[0, 0.8, 0]}
          />
        </Suspense>
      </Canvas>
    </SceneErrorBoundary>
  );
}
