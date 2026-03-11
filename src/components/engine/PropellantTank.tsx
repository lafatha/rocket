'use client';

import { useRef } from 'react';
import * as THREE from 'three';
import { EngineParameters } from '@/types/engine';

interface PropellantTankProps {
  params: EngineParameters;
  position: [number, number, number];
  wireframe?: boolean;
}

export default function PropellantTank({ params, position, wireframe }: PropellantTankProps) {
  const meshRef = useRef<THREE.Group>(null);
  const radius = params.tankDiameter / 2;
  const bodyLength = Math.max(0.05, params.tankLength - params.tankDiameter);
  const domeHeight = radius;

  if (radius <= 0) return null;

  return (
    <group ref={meshRef} position={position}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, bodyLength, 64]} />
        <meshStandardMaterial color="#c0c0c0" metalness={0.7} roughness={0.3} wireframe={wireframe} />
      </mesh>

      <mesh position={[0, bodyLength / 2, 0]} castShadow>
        <sphereGeometry args={[radius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#c0c0c0" metalness={0.7} roughness={0.3} side={THREE.DoubleSide} wireframe={wireframe} />
      </mesh>

      <mesh position={[0, -bodyLength / 2, 0]} rotation={[Math.PI, 0, 0]} castShadow>
        <sphereGeometry args={[radius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#c0c0c0" metalness={0.7} roughness={0.3} side={THREE.DoubleSide} wireframe={wireframe} />
      </mesh>

      <mesh position={[0, -bodyLength / 2 - domeHeight * 0.5, 0]}>
        <cylinderGeometry args={[0.02, 0.02, domeHeight, 16]} />
        <meshStandardMaterial color="#888" metalness={0.9} roughness={0.2} />
      </mesh>

      {[0.3, -0.3].map((yFrac, i) => (
        <mesh key={i} position={[0, yFrac * bodyLength / 2, 0]}>
          <torusGeometry args={[radius + 0.005, 0.005, 8, 64]} />
          <meshStandardMaterial color="#888" metalness={0.9} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
}
