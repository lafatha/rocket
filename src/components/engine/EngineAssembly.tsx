'use client';

import { useMemo } from 'react';
import { EngineParameters, PerformanceMetrics } from '@/types/engine';
import { computeAssemblyOffsets } from '@/lib/physics';
import CombustionChamber from './CombustionChamber';
import Nozzle from './Nozzle';
import InjectorPlate from './InjectorPlate';
import PropellantTank from './PropellantTank';
import ExhaustEffect from './ExhaustEffect';
import ThrustVector from './ThrustVector';
import ExplosionEffect from './ExplosionEffect';

interface EngineAssemblyProps {
  params: EngineParameters;
  performance: PerformanceMetrics | null;
  showExhaust: boolean;
  wireframe?: boolean;
  exploding?: boolean;
  onExplosionComplete?: () => void;
}

export default function EngineAssembly({
  params,
  performance,
  showExhaust,
  wireframe,
  exploding,
  onExplosionComplete,
}: EngineAssemblyProps) {
  const offsets = useMemo(() => computeAssemblyOffsets(params), [params]);

  return (
    <group>
      {!exploding && (
        <>
          <Nozzle
            params={params}
            position={offsets.nozzle}
            nozzleLength={offsets.nozzleLength}
            nozzleExitRadius={offsets.nozzleExitRadius}
            wireframe={wireframe}
          />
          <CombustionChamber params={params} position={offsets.combustionChamber} wireframe={wireframe} />
          <InjectorPlate params={params} position={offsets.injectorPlate} wireframe={wireframe} />
          <PropellantTank params={params} position={offsets.propellantTank} wireframe={wireframe} />

          <ExhaustEffect
            position={[0, offsets.nozzle[1] - offsets.nozzleLength / 2, 0]}
            exitRadius={offsets.nozzleExitRadius}
            performance={performance}
            isActive={showExhaust}
          />
          <ThrustVector
            position={[0, offsets.propellantTank[1] + params.tankLength / 2, 0]}
            performance={performance}
            isActive={showExhaust}
          />
        </>
      )}

      {exploding && (
        <ExplosionEffect
          active={true}
          origin={[0, offsets.combustionChamber[1], 0]}
          intensity={0.8}
          onComplete={onExplosionComplete ?? (() => {})}
        />
      )}
    </group>
  );
}
