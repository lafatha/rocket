// Physics simulation layer - rocket propulsion equations
import {
  EngineParameters,
  PerformanceMetrics,
  PROPELLANT_DATA,
} from '@/types/engine';

const R_UNIVERSAL = 8314.46; // J/(kmol·K)
const G0 = 9.80665;         // m/s² standard gravity
const P_ATM = 101325;       // Pa atmospheric pressure

function safeDivide(a: number, b: number, fallback = 0): number {
  if (!b || !isFinite(b) || Math.abs(b) < 1e-30) return fallback;
  const result = a / b;
  return isFinite(result) ? result : fallback;
}

export function computePerformance(params: EngineParameters): PerformanceMetrics {
  const prop = PROPELLANT_DATA[params.propellantType];
  if (!prop) {
    throw new Error(`Unknown propellant: ${params.propellantType}`);
  }

  const { gamma, molecularWeight, combustionTemp } = prop;
  const Pc = params.chamberPressure * 1e6; // MPa → Pa

  // Throat and exit areas (guard against zero diameter)
  const throatRadius = Math.max(params.nozzleThroatDiameter / 2, 0.001);
  const At = Math.PI * throatRadius * throatRadius;
  const Ae = At * Math.max(params.nozzleExpansionRatio, 1);

  // Characteristic velocity
  const R_specific = safeDivide(R_UNIVERSAL, molecularWeight, 287);
  const gp1 = gamma + 1;
  const gm1 = gamma - 1;

  const cStarDenom = gamma * Math.sqrt(Math.pow(2 / gp1, gp1 / gm1));
  const cStar = safeDivide(
    Math.sqrt(gamma * R_specific * combustionTemp),
    cStarDenom,
    1500
  );

  // Exit Mach number
  const exitMach = solveExitMach(params.nozzleExpansionRatio, gamma);

  // Exit pressure
  const exitPressure =
    Pc * Math.pow(1 + (gm1 / 2) * exitMach * exitMach, -gamma / gm1);

  // Exit temperature
  const Te = safeDivide(combustionTemp, 1 + (gm1 / 2) * exitMach * exitMach, 300);

  // Exhaust velocity
  const exhaustVelocity = exitMach * Math.sqrt(gamma * R_specific * Math.max(Te, 1));

  // Thrust coefficient
  const thrustCoefficient =
    gamma *
      Math.sqrt(
        (2 / gm1) *
          Math.pow(2 / gp1, gp1 / gm1) *
          Math.max(0, 1 - Math.pow(safeDivide(exitPressure, Pc, 0), gm1 / gamma))
      ) +
    safeDivide((exitPressure - P_ATM) * Ae, Pc * At, 0);

  // Mass flow rate
  const massFlowRate = safeDivide(Pc * At, cStar, 0.001);

  // Thrust
  const thrust = thrustCoefficient * Pc * At;

  // Specific impulse
  const specificImpulse = safeDivide(thrust, massFlowRate * G0, 0);

  // Burn time
  const totalPropellantMass = params.fuelMass * (1 + params.oxidizer_fuel_ratio);
  const burnTime = safeDivide(totalPropellantMass, massFlowRate, 0);

  // Delta-V (Tsiolkovsky)
  const dryMass = Math.max(totalPropellantMass * 0.08, 0.1);
  const m0 = totalPropellantMass + dryMass;
  const mf = dryMass;
  const massRatio = safeDivide(m0, mf, 1);
  const deltaV = exhaustVelocity * Math.log(Math.max(massRatio, 1.001));

  return {
    thrust: Math.round(thrust * 100) / 100,
    specificImpulse: Math.round(specificImpulse * 100) / 100,
    exhaustVelocity: Math.round(exhaustVelocity * 100) / 100,
    burnTime: Math.round(burnTime * 100) / 100,
    deltaV: Math.round(deltaV * 100) / 100,
    massFlowRate: Math.round(massFlowRate * 1000) / 1000,
    exitPressure: Math.round(exitPressure),
    exitMachNumber: Math.round(exitMach * 100) / 100,
    thrustCoefficient: Math.round(thrustCoefficient * 1000) / 1000,
    characteristicVelocity: Math.round(cStar * 100) / 100,
  };
}

/**
 * Solve for exit Mach number using area-Mach relation:
 * A/A* = (1/M) * ((2/(gamma+1)) * (1 + (gamma-1)/2 * M²))^((gamma+1)/(2*(gamma-1)))
 * Uses Newton-Raphson iteration for supersonic branch.
 */
function solveExitMach(areaRatio: number, gamma: number): number {
  const gp1 = gamma + 1;
  const gm1 = gamma - 1;

  function areaMachFunction(M: number): number {
    return (
      (1 / M) *
      Math.pow((2 / gp1) * (1 + (gm1 / 2) * M * M), gp1 / (2 * gm1)) -
      areaRatio
    );
  }

  function areaMachDerivative(M: number): number {
    const term = 1 + (gm1 / 2) * M * M;
    const exp = gp1 / (2 * gm1);
    const base = Math.pow((2 / gp1) * term, exp);
    return (
      (-1 / (M * M)) * base +
      (1 / M) * exp * Math.pow((2 / gp1) * term, exp - 1) * ((2 / gp1) * gm1 * M)
    );
  }

  // Newton-Raphson starting from supersonic guess
  let M = 1.0 + Math.sqrt(areaRatio);
  for (let i = 0; i < 50; i++) {
    const f = areaMachFunction(M);
    const fp = areaMachDerivative(M);
    if (Math.abs(fp) < 1e-15) break;
    const dM = f / fp;
    M -= dM;
    if (M < 1.001) M = 1.001; // keep supersonic
    if (Math.abs(dM) < 1e-10) break;
  }

  return M;
}

/**
 * Generate thrust curve data points over burn duration.
 */
export function generateThrustCurve(
  params: EngineParameters,
  numPoints: number = 100
): { time: number; thrust: number }[] {
  const perf = computePerformance(params);
  const points: { time: number; thrust: number }[] = [];
  const dt = perf.burnTime / numPoints;

  for (let i = 0; i <= numPoints; i++) {
    const t = i * dt;
    let thrustFactor: number;

    if (t < perf.burnTime * 0.02) {
      // Startup ramp (2% of burn time)
      thrustFactor = t / (perf.burnTime * 0.02);
    } else if (t > perf.burnTime * 0.95) {
      // Shutdown ramp (last 5% of burn time)
      thrustFactor = (perf.burnTime - t) / (perf.burnTime * 0.05);
    } else {
      // Steady state with minor fluctuations
      thrustFactor = 1.0 + 0.02 * Math.sin(t * 20);
    }

    points.push({
      time: Math.round(t * 100) / 100,
      thrust: Math.round(perf.thrust * Math.max(0, thrustFactor) * 100) / 100,
    });
  }

  return points;
}

/**
 * Calculate assembly offsets for engine components based on dimensions.
 */
export function computeAssemblyOffsets(params: EngineParameters) {
  // Nozzle length calculation (if auto)
  const nozzleExitRadius =
    (params.nozzleThroatDiameter / 2) * Math.sqrt(params.nozzleExpansionRatio);
  const nozzleLength =
    params.nozzleLength > 0
      ? params.nozzleLength
      : (nozzleExitRadius - params.nozzleThroatDiameter / 2) / Math.tan(Math.PI / 12);

  // Stack bottom-up: nozzle → chamber → injector → tank
  const nozzleY = 0;
  const chamberY = nozzleY + nozzleLength / 2 + params.chamberLength / 2;
  const injectorY = chamberY + params.chamberLength / 2 + 0.02;
  const tankY = injectorY + 0.02 + params.tankLength / 2;

  return {
    nozzle: [0, nozzleY, 0] as [number, number, number],
    combustionChamber: [0, chamberY, 0] as [number, number, number],
    injectorPlate: [0, injectorY, 0] as [number, number, number],
    propellantTank: [0, tankY, 0] as [number, number, number],
    nozzleLength,
    nozzleExitRadius,
    totalHeight: tankY + params.tankLength / 2,
  };
}
