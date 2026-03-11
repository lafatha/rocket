import { EngineParameters, PROPELLANT_DATA } from '@/types/engine';

export interface ValidationError {
  field: string;
  message: string;
  value: unknown;
}

interface RangeSpec {
  min: number;
  max: number;
  label: string;
}

const RANGES: Record<string, RangeSpec> = {
  chamberDiameter:       { min: 0.05,  max: 3.0,   label: 'Chamber Diameter' },
  chamberLength:         { min: 0.05,  max: 5.0,   label: 'Chamber Length' },
  chamberPressure:       { min: 0.5,   max: 30.0,  label: 'Chamber Pressure' },
  chamberWallThickness:  { min: 0.002, max: 0.1,   label: 'Wall Thickness' },
  nozzleThroatDiameter:  { min: 0.01,  max: 2.0,   label: 'Throat Diameter' },
  nozzleExpansionRatio:  { min: 1.5,   max: 100,   label: 'Expansion Ratio' },
  nozzleLength:          { min: 0,     max: 5.0,   label: 'Nozzle Length' },
  injectorCount:         { min: 1,     max: 200,   label: 'Injector Count' },
  injectorDiameter:      { min: 0.02,  max: 3.0,   label: 'Injector Diameter' },
  fuelMass:              { min: 1,     max: 50000,  label: 'Fuel Mass' },
  oxidizer_fuel_ratio:   { min: 0.5,   max: 10.0,  label: 'O/F Ratio' },
  tankDiameter:          { min: 0.05,  max: 5.0,   label: 'Tank Diameter' },
  tankLength:            { min: 0.1,   max: 10.0,  label: 'Tank Length' },
};

const REQUIRED_NUMERIC_FIELDS = [
  'chamberDiameter', 'chamberLength', 'chamberPressure', 'chamberWallThickness',
  'nozzleThroatDiameter', 'nozzleExpansionRatio',
  'injectorCount', 'injectorDiameter',
  'fuelMass', 'oxidizer_fuel_ratio',
  'tankDiameter', 'tankLength',
];

export function validateParams(params: Partial<EngineParameters>): ValidationError[] {
  const errors: ValidationError[] = [];

  // Check required fields exist and are numbers
  for (const field of REQUIRED_NUMERIC_FIELDS) {
    const val = (params as Record<string, unknown>)[field];
    if (val === undefined || val === null) {
      errors.push({ field, message: `${RANGES[field]?.label ?? field} is required`, value: val });
    } else if (typeof val !== 'number' || !isFinite(val)) {
      errors.push({ field, message: `${RANGES[field]?.label ?? field} must be a finite number`, value: val });
    }
  }

  if (errors.length > 0) return errors;

  // Range checks
  for (const [field, spec] of Object.entries(RANGES)) {
    const val = (params as Record<string, number>)[field];
    if (val !== undefined && (val < spec.min || val > spec.max)) {
      errors.push({
        field,
        message: `${spec.label} must be between ${spec.min} and ${spec.max}`,
        value: val,
      });
    }
  }

  // Propellant type
  if (params.propellantType && !PROPELLANT_DATA[params.propellantType]) {
    errors.push({
      field: 'propellantType',
      message: `Unknown propellant type: ${params.propellantType}`,
      value: params.propellantType,
    });
  }

  // Cross-field: throat must be smaller than chamber
  if (params.nozzleThroatDiameter && params.chamberDiameter &&
      params.nozzleThroatDiameter >= params.chamberDiameter) {
    errors.push({
      field: 'nozzleThroatDiameter',
      message: 'Throat diameter must be less than chamber diameter',
      value: params.nozzleThroatDiameter,
    });
  }

  return errors;
}

/** Clamp a parameter set to valid ranges, filling defaults for missing values. */
export function sanitizeParams(raw: Partial<EngineParameters>, defaults: EngineParameters): EngineParameters {
  const result = { ...defaults };
  for (const [field, spec] of Object.entries(RANGES)) {
    const val = (raw as Record<string, unknown>)[field];
    if (typeof val === 'number' && isFinite(val)) {
      (result as unknown as Record<string, number>)[field] = Math.max(spec.min, Math.min(spec.max, val));
    }
  }
  if (raw.propellantType && PROPELLANT_DATA[raw.propellantType]) {
    result.propellantType = raw.propellantType;
  }
  return result;
}

/** Safe division that returns 0 instead of Infinity/NaN */
export function safeDivide(a: number, b: number, fallback = 0): number {
  if (b === 0 || !isFinite(a) || !isFinite(b)) return fallback;
  const result = a / b;
  return isFinite(result) ? result : fallback;
}
