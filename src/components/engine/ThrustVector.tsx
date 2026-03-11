'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PerformanceMetrics } from '@/types/engine';

interface ThrustVectorProps {
  position: [number, number, number];
  performance: PerformanceMetrics | null;
  isActive: boolean;
}

export default function ThrustVector({ position, performance, isActive }: ThrustVectorProps) {
  const arrowRef = useRef<THREE.Group>(null);

  const arrowLength = useMemo(() => {
    if (!performance) return 0.5;
    // Scale arrow based on thrust (log scale for visual)
    return Math.min(2, 0.3 + Math.log10(Math.max(1, performance.thrust)) * 0.3);
  }, [performance]);

  useFrame(() => {
    if (arrowRef.current && isActive) {
      // Subtle pulsing animation
      const scale = 1 + Math.sin(Date.now() * 0.005) * 0.05;
      arrowRef.current.scale.set(1, scale, 1);
    }
  });

  if (!isActive || !performance) return null;

  return (
    <group ref={arrowRef} position={position}>
      {/* Arrow shaft */}
      <mesh position={[0, arrowLength / 2 + 0.1, 0]}>
        <cylinderGeometry args={[0.01, 0.01, arrowLength, 8]} />
        <meshStandardMaterial color="#00ff88" emissive="#00ff88" emissiveIntensity={0.5} />
      </mesh>
      {/* Arrow head */}
      <mesh position={[0, arrowLength + 0.15, 0]}>
        <coneGeometry args={[0.03, 0.08, 8]} />
        <meshStandardMaterial color="#00ff88" emissive="#00ff88" emissiveIntensity={0.5} />
      </mesh>
      {/* Thrust label - display N value */}
    </group>
  );
}
