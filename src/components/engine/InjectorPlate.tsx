'use client';

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { EngineParameters } from '@/types/engine';

interface InjectorPlateProps {
  params: EngineParameters;
  position: [number, number, number];
  wireframe?: boolean;
}

export default function InjectorPlate({ params, position, wireframe }: InjectorPlateProps) {
  const meshRef = useRef<THREE.Group>(null);
  const plateRadius = params.injectorDiameter / 2;
  const holeRadius = Math.max(0.001, plateRadius * 0.02);

  const holePositions = useMemo(() => {
    if (plateRadius <= 0) return [];
    const positions: [number, number][] = [];
    const count = Math.max(1, Math.round(params.injectorCount));

    if (count <= 1) { positions.push([0, 0]); return positions; }

    positions.push([0, 0]);
    let remaining = count - 1;
    let ring = 1;

    while (remaining > 0) {
      const ringRadius = plateRadius * 0.3 * ring;
      const holesInRing = Math.min(remaining, Math.max(6, ring * 6));
      for (let i = 0; i < holesInRing; i++) {
        const angle = (2 * Math.PI * i) / holesInRing;
        positions.push([ringRadius * Math.cos(angle), ringRadius * Math.sin(angle)]);
      }
      remaining -= holesInRing;
      ring++;
    }
    return positions;
  }, [params.injectorCount, plateRadius]);

  if (plateRadius <= 0) return null;

  return (
    <group ref={meshRef} position={position}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[plateRadius, plateRadius, 0.025, 64]} />
        <meshStandardMaterial color="#6b8e23" metalness={0.8} roughness={0.3} wireframe={wireframe} />
      </mesh>

      {holePositions.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.013, z]}>
          <cylinderGeometry args={[holeRadius, holeRadius, 0.03, 8]} />
          <meshStandardMaterial color="#1a1a2e" emissive="#ff6600" emissiveIntensity={0.3} />
        </mesh>
      ))}

      <mesh castShadow>
        <torusGeometry args={[plateRadius * 0.98, 0.008, 8, 64]} />
        <meshStandardMaterial color="#5a5a6a" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
}
