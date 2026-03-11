'use client';

import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { EngineParameters } from '@/types/engine';

interface NozzleProps {
  params: EngineParameters;
  position: [number, number, number];
  nozzleLength: number;
  nozzleExitRadius: number;
  wireframe?: boolean;
}

export default function Nozzle({ params, position, nozzleLength, nozzleExitRadius, wireframe }: NozzleProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const throatRadius = params.nozzleThroatDiameter / 2;
  const chamberRadius = params.chamberDiameter / 2;
  const wallThick = params.chamberWallThickness;

  const geometry = useMemo(() => {
    if (throatRadius <= 0 || chamberRadius <= 0 || nozzleLength <= 0 || nozzleExitRadius <= 0) return null;

    const points: THREE.Vector2[] = [];
    const segments = 64;

    const convergentLength = nozzleLength * 0.3;
    for (let i = 0; i <= segments / 3; i++) {
      const t = i / (segments / 3);
      const y = convergentLength * t;
      const r = chamberRadius + (throatRadius - chamberRadius) * (3 * t * t - 2 * t * t * t);
      points.push(new THREE.Vector2(Math.max(0.001, r + wallThick), -y));
    }

    const divergentLength = nozzleLength * 0.7;
    for (let i = 1; i <= segments; i++) {
      const t = i / segments;
      const y = convergentLength + divergentLength * t;
      const r = throatRadius + (nozzleExitRadius - throatRadius) * Math.sqrt(t);
      points.push(new THREE.Vector2(Math.max(0.001, r + wallThick), -y));
    }

    const halfLen = nozzleLength / 2;
    const centeredPoints = points.map(
      (p) => new THREE.Vector2(p.x, p.y + halfLen)
    );

    const geo = new THREE.LatheGeometry(centeredPoints, 64);
    geo.computeVertexNormals();
    return geo;
  }, [throatRadius, chamberRadius, nozzleExitRadius, nozzleLength, wallThick]);

  useEffect(() => {
    return () => { geometry?.dispose(); };
  }, [geometry]);

  if (!geometry) return null;

  return (
    <group position={position}>
      <mesh ref={meshRef} geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          color="#4a4a5a"
          metalness={0.9}
          roughness={0.2}
          side={THREE.DoubleSide}
          wireframe={wireframe}
        />
      </mesh>
      <mesh position={[0, nozzleLength * 0.2, 0]}>
        <cylinderGeometry args={[throatRadius * 0.9, throatRadius * 0.9, 0.02, 32]} />
        <meshStandardMaterial
          color="#ff6600"
          emissive="#ff4400"
          emissiveIntensity={0.5}
          transparent
          opacity={0.4}
        />
      </mesh>
    </group>
  );
}
