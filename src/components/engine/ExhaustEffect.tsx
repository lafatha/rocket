'use client';

import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PerformanceMetrics } from '@/types/engine';

interface ExhaustEffectProps {
  position: [number, number, number];
  exitRadius: number;
  performance: PerformanceMetrics | null;
  isActive: boolean;
}

export default function ExhaustEffect({
  position,
  exitRadius,
  performance,
  isActive,
}: ExhaustEffectProps) {
  const particlesRef = useRef<THREE.Points>(null);
  const exhaustConeRef = useRef<THREE.Mesh>(null);
  const safeRadius = Math.max(0.01, exitRadius);
  const particleCount = 500;

  const { positions, velocities } = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const vel = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * safeRadius * 0.8;
      pos[i * 3] = Math.cos(angle) * r;
      pos[i * 3 + 1] = -Math.random() * 2;
      pos[i * 3 + 2] = Math.sin(angle) * r;
      vel[i * 3] = (Math.random() - 0.5) * 0.02;
      vel[i * 3 + 1] = -(0.05 + Math.random() * 0.1);
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
    }
    return { positions: pos, velocities: vel };
  }, [safeRadius]);

  // Dispose particle geometry on unmount
  useEffect(() => {
    return () => {
      if (particlesRef.current) {
        particlesRef.current.geometry?.dispose();
        const mat = particlesRef.current.material;
        if (mat && 'dispose' in mat) (mat as THREE.Material).dispose();
      }
    };
  }, []);

  useFrame((_, delta) => {
    if (!particlesRef.current || !isActive) return;

    const posAttr = particlesRef.current.geometry?.attributes?.position;
    if (!posAttr) return;
    const array = posAttr.array as Float32Array;

    for (let i = 0; i < particleCount; i++) {
      array[i * 3] += velocities[i * 3] * delta * 60;
      array[i * 3 + 1] += velocities[i * 3 + 1] * delta * 60;
      array[i * 3 + 2] += velocities[i * 3 + 2] * delta * 60;

      if (array[i * 3 + 1] < -3) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.random() * safeRadius * 0.6;
        array[i * 3] = Math.cos(angle) * r;
        array[i * 3 + 1] = 0;
        array[i * 3 + 2] = Math.sin(angle) * r;
      }
    }
    posAttr.needsUpdate = true;

    if (exhaustConeRef.current) {
      const mat = exhaustConeRef.current.material;
      if (mat && 'opacity' in mat) {
        (mat as THREE.MeshStandardMaterial).opacity = 0.15 + Math.sin(Date.now() * 0.01) * 0.05;
      }
    }
  });

  if (!isActive) return null;

  const thrustIntensity = performance
    ? Math.min(performance.thrust / 100000, 1)
    : 0.5;

  return (
    <group position={position}>
      <mesh ref={exhaustConeRef} position={[0, -0.8, 0]}>
        <coneGeometry args={[safeRadius * (1.5 + thrustIntensity), 1.6 + thrustIntensity, 32]} />
        <meshStandardMaterial
          color="#ff6600"
          emissive="#ff4400"
          emissiveIntensity={1.5 * thrustIntensity}
          transparent
          opacity={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh position={[0, -0.4, 0]}>
        <coneGeometry args={[safeRadius * 0.4, 0.8, 16]} />
        <meshStandardMaterial
          color="#ffffcc"
          emissive="#ffffff"
          emissiveIntensity={2}
          transparent
          opacity={0.4 * thrustIntensity}
        />
      </mesh>

      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.015} color="#ff8844" transparent opacity={0.6} sizeAttenuation />
      </points>
    </group>
  );
}
