import { NextRequest, NextResponse } from 'next/server';
import { EngineParameters, AIOptimizationResult, DEFAULT_PARAMS, PROPELLANT_DATA } from '@/types/engine';
import { computePerformance } from '@/lib/physics';
import { validateParams, sanitizeParams } from '@/lib/validation';

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();
    const errors = validateParams(raw);
    if (errors.length > 0) {
      return NextResponse.json(
        { error: 'Validation failed', details: errors },
        { status: 400 }
      );
    }

    const params: EngineParameters = sanitizeParams(raw, DEFAULT_PARAMS);
    const currentPerf = computePerformance(params);
    const prop = PROPELLANT_DATA[params.propellantType];
    if (!prop) {
      return NextResponse.json(
        { error: `Unknown propellant type: ${params.propellantType}` },
        { status: 400 }
      );
    }

    // --- AI Optimization Logic ---
    // Heuristic optimization based on propulsion engineering principles

    const suggestions: string[] = [];
    const recommended: Partial<EngineParameters> = {};

    // 1. Optimal expansion ratio for sea-level operation
    // For sea-level engines, optimal ε is where Pe ≈ Pa
    const optimalExpansionRatio = estimateOptimalExpansionRatio(
      params.chamberPressure,
      prop.gamma
    );
    if (Math.abs(params.nozzleExpansionRatio - optimalExpansionRatio) > 2) {
      recommended.nozzleExpansionRatio = Math.round(optimalExpansionRatio);
      suggestions.push(
        `Adjust expansion ratio to ~${Math.round(optimalExpansionRatio)}:1 for optimal sea-level performance`
      );
    }

    // 2. Chamber L* (characteristic length) optimization
    const chamberVolume =
      Math.PI * Math.pow(params.chamberDiameter / 2, 2) * params.chamberLength;
    const throatArea = Math.PI * Math.pow(params.nozzleThroatDiameter / 2, 2);
    const Lstar = chamberVolume / throatArea;
    const optimalLstar = getOptimalLstar(params.propellantType);

    if (Lstar < optimalLstar * 0.7) {
      const newLength =
        (optimalLstar * throatArea) /
        (Math.PI * Math.pow(params.chamberDiameter / 2, 2));
      recommended.chamberLength = Math.round(newLength * 100) / 100;
      suggestions.push(
        `Increase chamber length to ${recommended.chamberLength}m (L* = ${optimalLstar.toFixed(1)}m for ${params.propellantType})`
      );
    } else if (Lstar > optimalLstar * 1.5) {
      const newLength =
        (optimalLstar * throatArea) /
        (Math.PI * Math.pow(params.chamberDiameter / 2, 2));
      recommended.chamberLength = Math.round(newLength * 100) / 100;
      suggestions.push(
        `Decrease chamber length to ${recommended.chamberLength}m to reduce mass without impacting combustion efficiency`
      );
    }

    // 3. O/F ratio optimization
    const optimalOF = getOptimalOFRatio(params.propellantType);
    if (Math.abs(params.oxidizer_fuel_ratio - optimalOF) > 0.3) {
      recommended.oxidizer_fuel_ratio = optimalOF;
      suggestions.push(
        `Adjust O/F ratio to ${optimalOF} for optimal ${params.propellantType} performance`
      );
    }

    // 4. Chamber pressure recommendation
    if (params.chamberPressure < 5) {
      recommended.chamberPressure = 7.0;
      suggestions.push(
        'Increase chamber pressure to ≥7 MPa for better performance (higher Isp and thrust coefficient)'
      );
    }

    // 5. Contraction ratio check
    const contractionRatio =
      Math.pow(params.chamberDiameter / 2, 2) /
      Math.pow(params.nozzleThroatDiameter / 2, 2);
    if (contractionRatio < 2.5) {
      const newThroat = params.chamberDiameter / Math.sqrt(3.5);
      recommended.nozzleThroatDiameter = Math.round(newThroat * 100) / 100;
      suggestions.push(
        `Reduce throat diameter to ${recommended.nozzleThroatDiameter}m for a contraction ratio of ~3.5:1`
      );
    }

    if (suggestions.length === 0) {
      suggestions.push('Current design parameters are well-balanced.');
      suggestions.push('Consider testing at different chamber pressures for sensitivity analysis.');
    }

    // Compute predicted performance with recommended params
    const optimizedParams = { ...params, ...recommended };
    const predictedPerformance = computePerformance(optimizedParams);

    // Confidence based on how many parameters were already near optimal
    const numChanges = Object.keys(recommended).length;
    const confidence = Math.max(0.6, 1.0 - numChanges * 0.08);

    const result: AIOptimizationResult = {
      recommendedParams: recommended,
      predictedPerformance,
      confidence: Math.round(confidence * 100) / 100,
      suggestions,
    };

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: `Optimization failed: ${(error as Error).message}` },
      { status: 500 }
    );
  }
}

/**
 * Estimate optimal expansion ratio for sea-level operation where Pe ≈ Pa.
 */
function estimateOptimalExpansionRatio(chamberPressureMPa: number, gamma: number): number {
  const Pc = chamberPressureMPa * 1e6;
  const Pa = 101325;
  const pressureRatio = Pc / Pa;

  // Approximate: ε ≈ (Pc/Pa)^(1/gamma) * correction
  const gp1 = gamma + 1;
  const gm1 = gamma - 1;

  // Using isentropic relations iteratively
  let epsilon = 1;
  for (let i = 0; i < 20; i++) {
    const Me2 = (2 / gm1) * (Math.pow(pressureRatio, gm1 / gamma) - 1);
    if (Me2 <= 0) break;
    const Me = Math.sqrt(Me2);
    epsilon =
      (1 / Me) *
      Math.pow((2 / gp1) * (1 + (gm1 / 2) * Me2), gp1 / (2 * gm1));
  }

  return Math.max(4, Math.min(80, epsilon));
}

/**
 * Optimal characteristic length L* for different propellant combinations.
 */
function getOptimalLstar(propellantType: string): number {
  const table: Record<string, number> = {
    'LOX/RP-1': 1.02,    // meters
    'LOX/LH2': 0.76,
    'N2O4/UDMH': 0.89,
    'Solid': 1.27,
  };
  return table[propellantType] ?? 1.0;
}

/**
 * Optimal O/F ratios for maximum Isp.
 */
function getOptimalOFRatio(propellantType: string): number {
  const table: Record<string, number> = {
    'LOX/RP-1': 2.56,
    'LOX/LH2': 6.0,
    'N2O4/UDMH': 2.15,
    'Solid': 2.5,
  };
  return table[propellantType] ?? 2.5;
}
