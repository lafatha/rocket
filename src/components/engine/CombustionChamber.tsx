'use client';

import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { EngineParameters } from '@/types/engine';

interface CombustionChamberProps {
  params: EngineParameters;
  position: [number, number, number];
  wireframe?: boolean;
}

export default function CombustionChamber({ params, position, wireframe }: CombustionChamberProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const radius = params.chamberDiameter / 2;
  const wallThick = params.chamberWallThickness;

  const geometry = useMemo(() => {
    if (radius <= 0 || wallThick <= 0 || params.chamberLength <= 0) return null;
    const shape = new THREE.Shape();
    shape.moveTo(radius + wallThick, 0);
    shape.lineTo(radius + wallThick, params.chamberLength);
    shape.lineTo(radius, params.chamberLength);
    shape.lineTo(radius, 0);
    shape.lineTo(radius + wallThick, 0);

    const geo = new THREE.LatheGeometry(
      shape.getPoints(32).map((p) => new THREE.Vector2(p.x, p.y - params.chamberLength / 2)),
      64
    );
    geo.computeVertexNormals();
    return geo;
  }, [radius, wallThick, params.chamberLength]);

  useEffect(() => {
    return () => { geometry?.dispose(); };
  }, [geometry]);

  if (!geometry) return null;

  return (
    <group position={position}>
      <mesh ref={meshRef} geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          color="#8b7355"
          metalness={0.85}
          roughness={0.25}
          side={THREE.DoubleSide}
          wireframe={wireframe}
        />
      </mesh>
      <mesh>
        <cylinderGeometry args={[radius * 0.95, radius * 0.95, params.chamberLength * 0.9, 32]} />
        <meshStandardMaterial
          color="#ff4500"
          emissive="#ff2200"
          emissiveIntensity={0.3}
          transparent
          opacity={0.15}
          wireframe={wireframe}
        />
      </mesh>
    </group>
  );
}
