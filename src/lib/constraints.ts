import { EngineParameters, PROPELLANT_DATA } from '@/types/engine';

export type ConstraintSeverity = 'nominal' | 'warning' | 'critical';

export interface ConstraintViolation {
  id: string;
  severity: ConstraintSeverity;
  parameter: string;
  message: string;
  currentValue: number;
  limit: number;
  recommendation: string;
}

// Material yield strengths (simplified)
const MATERIAL_YIELD_MPA = 800; // Inconel 718 approximate

export function evaluateConstraints(params: EngineParameters, _performance?: unknown): ConstraintViolation[] {
  const violations: ConstraintViolation[] = [];
  const prop = PROPELLANT_DATA[params.propellantType];
  if (!prop) return violations;

  // 1. Chamber pressure vs. wall hoop stress
  // σ_hoop = P * r / t  (thin-wall cylinder)
  const chamberRadius = params.chamberDiameter / 2;
  const hoopStress = (params.chamberPressure * chamberRadius) / params.chamberWallThickness; // MPa
  const safetyFactor = MATERIAL_YIELD_MPA / hoopStress;

  if (safetyFactor < 1.0) {
    violations.push({
      id: 'hoop-stress-critical',
      severity: 'critical',
      parameter: 'chamberPressure',
      message: `Wall rupture: hoop stress ${hoopStress.toFixed(0)} MPa exceeds material yield ${MATERIAL_YIELD_MPA} MPa`,
      currentValue: hoopStress,
      limit: MATERIAL_YIELD_MPA,
      recommendation: `Increase wall thickness to ≥${((params.chamberPressure * chamberRadius) / MATERIAL_YIELD_MPA * 1.5).toFixed(4)}m or reduce chamber pressure`,
    });
  } else if (safetyFactor < 1.5) {
    violations.push({
      id: 'hoop-stress-warning',
      severity: 'warning',
      parameter: 'chamberPressure',
      message: `Low safety factor: ${safetyFactor.toFixed(2)}x (recommended ≥1.5x)`,
      currentValue: safetyFactor,
      limit: 1.5,
      recommendation: 'Increase wall thickness or reduce chamber pressure for adequate safety margin',
    });
  }

  // 2. Thermal limit check
  const maxWallTemp = 1200; // K — nickel alloy limit
  // Rough estimate: inner wall temp ≈ Tc * 0.3 (with regenerative cooling)
  const estimatedWallTemp = prop.combustionTemp * 0.3;
  if (estimatedWallTemp > maxWallTemp) {
    violations.push({
      id: 'thermal-limit',
      severity: 'critical',
      parameter: 'propellantType',
      message: `Estimated wall temperature ${estimatedWallTemp.toFixed(0)}K exceeds material limit ${maxWallTemp}K`,
      currentValue: estimatedWallTemp,
      limit: maxWallTemp,
      recommendation: 'Use regenerative cooling or ablative liner; reduce chamber pressure',
    });
  } else if (estimatedWallTemp > maxWallTemp * 0.85) {
    violations.push({
      id: 'thermal-warning',
      severity: 'warning',
      parameter: 'propellantType',
      message: `Wall temperature ${estimatedWallTemp.toFixed(0)}K approaching material limit ${maxWallTemp}K`,
      currentValue: estimatedWallTemp,
      limit: maxWallTemp,
      recommendation: 'Monitor thermal margins; consider enhanced cooling',
    });
  }

  // 3. Contraction ratio
  const contractionRatio = Math.pow(chamberRadius, 2) / Math.pow(params.nozzleThroatDiameter / 2, 2);
  if (contractionRatio < 2.0) {
    violations.push({
      id: 'contraction-low',
      severity: 'warning',
      parameter: 'nozzleThroatDiameter',
      message: `Contraction ratio ${contractionRatio.toFixed(1)}:1 below minimum 2.0:1`,
      currentValue: contractionRatio,
      limit: 2.0,
      recommendation: 'Reduce throat diameter or increase chamber diameter',
    });
  }
  if (contractionRatio > 8.0) {
    violations.push({
      id: 'contraction-high',
      severity: 'warning',
      parameter: 'nozzleThroatDiameter',
      message: `Contraction ratio ${contractionRatio.toFixed(1)}:1 above recommended 8.0:1`,
      currentValue: contractionRatio,
      limit: 8.0,
      recommendation: 'Increase throat diameter or decrease chamber diameter',
    });
  }

  // 4. Expansion ratio sanity
  if (params.nozzleExpansionRatio > 50) {
    violations.push({
      id: 'expansion-high',
      severity: 'warning',
      parameter: 'nozzleExpansionRatio',
      message: `Expansion ratio ${params.nozzleExpansionRatio}:1 very high (typical sea-level: 8-15)`,
      currentValue: params.nozzleExpansionRatio,
      limit: 50,
      recommendation: 'High expansion ratios are for vacuum engines only; sea-level use causes flow separation',
    });
  }

  // 5. Chamber pressure too low for stable combustion
  if (params.chamberPressure < 1.5) {
    violations.push({
      id: 'pressure-low',
      severity: 'warning',
      parameter: 'chamberPressure',
      message: `Chamber pressure ${params.chamberPressure} MPa may be insufficient for stable combustion`,
      currentValue: params.chamberPressure,
      limit: 1.5,
      recommendation: 'Increase chamber pressure to ≥2 MPa for stable operation',
    });
  }

  // 6. Structural mass fraction
  const totalPropMass = params.fuelMass * (1 + params.oxidizer_fuel_ratio);
  const structMassEstimate = totalPropMass * 0.08;
  const massRatio = totalPropMass / (totalPropMass + structMassEstimate);
  if (massRatio > 0.95) {
    violations.push({
      id: 'mass-ratio-warning',
      severity: 'warning',
      parameter: 'fuelMass',
      message: `Mass ratio ${massRatio.toFixed(3)} is very aggressive (structural integrity concern)`,
      currentValue: massRatio,
      limit: 0.95,
      recommendation: 'Verify structural design supports this mass fraction',
    });
  }

  return violations;
}

/** Find the weakest constraint (most critical, lowest margin) */
export function findWeakestConstraint(violations: ConstraintViolation[]): ConstraintViolation | null {
  const critical = violations.filter(v => v.severity === 'critical');
  if (critical.length > 0) return critical[0];
  const warnings = violations.filter(v => v.severity === 'warning');
  if (warnings.length > 0) return warnings[0];
  return null;
}

/** Check if params would cause a failure (any critical violation) */
export function wouldCauseFailure(params: EngineParameters, _performance?: unknown): boolean {
  return evaluateConstraints(params).some(v => v.severity === 'critical');
}
