'use client';

import { useRef, useState, useMemo, useEffect, useCallback } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface ExplosionEffectProps {
  active: boolean;
  origin: [number, number, number];
  intensity: number; // 0-1
  onComplete: () => void;
}

const FRAGMENT_COUNT = 80;
const PARTICLE_COUNT = 300;
const EXPLOSION_DURATION = 3.0; // seconds

export default function ExplosionEffect({ active, origin, intensity, onComplete }: ExplosionEffectProps) {
  const groupRef = useRef<THREE.Group>(null);
  const fragmentsRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const shockwaveRef = useRef<THREE.Mesh>(null);
  const flashRef = useRef<THREE.PointLight>(null);
  const { camera } = useThree();

  const [elapsed, setElapsed] = useState(0);
  const startTimeRef = useRef(0);
  const cameraShakeRef = useRef(new THREE.Vector3());
  const originalCamPos = useRef(new THREE.Vector3());

  // Generate fragment velocities and rotations
  const fragmentData = useMemo(() => {
    const velocities: THREE.Vector3[] = [];
    const rotSpeeds: THREE.Vector3[] = [];
    const dummy = new THREE.Object3D();

    for (let i = 0; i < FRAGMENT_COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const speed = (0.5 + Math.random() * 2.0) * intensity;
      velocities.push(new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed * 1.3 + Math.random() * 0.5,
        Math.sin(phi) * Math.sin(theta) * speed,
      ));
      rotSpeeds.push(new THREE.Vector3(
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 8,
      ));
    }
    return { velocities, rotSpeeds, dummy };
  }, [intensity]);

  // Particle system buffers
  const particleBuffers = useMemo(() => {
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const velocities = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const fireColors = [
      [1.0, 0.4, 0.1], [1.0, 0.6, 0.0], [1.0, 0.2, 0.0],
      [0.8, 0.1, 0.0], [1.0, 0.8, 0.2],
    ];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const speed = (1.0 + Math.random() * 3.0) * intensity;
      positions[i * 3] = 0;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = 0;
      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i * 3 + 1] = Math.cos(phi) * speed * 0.8 + Math.random();
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
      const c = fireColors[Math.floor(Math.random() * fireColors.length)];
      colors[i * 3] = c[0];
      colors[i * 3 + 1] = c[1];
      colors[i * 3 + 2] = c[2];
    }
    return { positions, velocities, colors };
  }, [intensity]);

  // Capture camera position when explosion starts
  useEffect(() => {
    if (active) {
      startTimeRef.current = 0;
      setElapsed(0);
      originalCamPos.current.copy(camera.position);
    }
  }, [active, camera]);

  useFrame((_, delta) => {
    if (!active) return;

    const t = startTimeRef.current + delta;
    startTimeRef.current = t;
    setElapsed(t);

    if (t > EXPLOSION_DURATION) {
      // Restore camera
      camera.position.copy(originalCamPos.current);
      onComplete();
      return;
    }

    const progress = t / EXPLOSION_DURATION;

    // Flash light
    if (flashRef.current) {
      flashRef.current.intensity = progress < 0.1
        ? 50 * intensity * (1 - progress / 0.1)
        : 0;
    }

    // Shockwave ring
    if (shockwaveRef.current) {
      const shockScale = progress * 4 * intensity;
      shockwaveRef.current.scale.set(shockScale, shockScale, shockScale);
      const mat = shockwaveRef.current.material as THREE.MeshBasicMaterial;
      if (mat) mat.opacity = Math.max(0, 0.6 - progress * 0.8);
    }

    // Fragments
    if (fragmentsRef.current) {
      const gravity = -2.0;
      for (let i = 0; i < FRAGMENT_COUNT; i++) {
        const v = fragmentData.velocities[i];
        const r = fragmentData.rotSpeeds[i];
        const d = fragmentData.dummy;

        d.position.set(
          origin[0] + v.x * t,
          origin[1] + v.y * t + 0.5 * gravity * t * t,
          origin[2] + v.z * t,
        );
        d.rotation.set(r.x * t, r.y * t, r.z * t);
        const fadeScale = Math.max(0.01, 1 - progress * 0.5);
        d.scale.setScalar(fadeScale * (0.5 + Math.random() * 0.5));
        d.updateMatrix();
        fragmentsRef.current.setMatrixAt(i, d.matrix);
      }
      fragmentsRef.current.instanceMatrix.needsUpdate = true;
      const fragMat = fragmentsRef.current.material as THREE.MeshStandardMaterial;
      if (fragMat) fragMat.opacity = Math.max(0, 1 - progress);
    }

    // Particles
    if (particlesRef.current) {
      const posAttr = particlesRef.current.geometry.attributes.position;
      if (posAttr) {
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          arr[i * 3] = origin[0] + particleBuffers.velocities[i * 3] * t;
          arr[i * 3 + 1] = origin[1] + particleBuffers.velocities[i * 3 + 1] * t - t * t * 0.5;
          arr[i * 3 + 2] = origin[2] + particleBuffers.velocities[i * 3 + 2] * t;
        }
        posAttr.needsUpdate = true;
      }
      const ptMat = particlesRef.current.material as THREE.PointsMaterial;
      if (ptMat) ptMat.opacity = Math.max(0, 0.8 - progress * 0.9);
    }

    // Camera shake
    if (progress < 0.5) {
      const shakeIntensity = 0.03 * intensity * (1 - progress * 2);
      cameraShakeRef.current.set(
        (Math.random() - 0.5) * shakeIntensity,
        (Math.random() - 0.5) * shakeIntensity,
        (Math.random() - 0.5) * shakeIntensity,
      );
      camera.position.copy(originalCamPos.current).add(cameraShakeRef.current);
    } else {
      camera.position.copy(originalCamPos.current);
    }
  });

  if (!active) return null;

  return (
    <group ref={groupRef} position={origin}>
      {/* Flash */}
      <pointLight ref={flashRef} color="#ffffff" intensity={0} distance={20} />

      {/* Shockwave ring */}
      <mesh ref={shockwaveRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.8, 1.0, 32]} />
        <meshBasicMaterial color="#ff8844" transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>

      {/* Fragments */}
      <instancedMesh ref={fragmentsRef} args={[undefined, undefined, FRAGMENT_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.04, 0.04, 0.04]} />
        <meshStandardMaterial color="#555" metalness={0.8} roughness={0.3} transparent />
      </instancedMesh>

      {/* Fire particles */}
      <points ref={particlesRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particleBuffers.positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[particleBuffers.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.04} vertexColors transparent opacity={0.8} sizeAttenuation />
      </points>
    </group>
  );
}
