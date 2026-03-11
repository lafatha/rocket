import { validateParams, sanitizeParams, safeDivide } from '@/lib/validation';
import { DEFAULT_PARAMS } from '@/types/engine';

describe('validateParams', () => {
  it('returns no errors for valid default params', () => {
    const errors = validateParams(DEFAULT_PARAMS);
    expect(errors).toHaveLength(0);
  });

  it('rejects missing required fields', () => {
    const errors = validateParams({});
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some(e => e.field === 'chamberDiameter')).toBe(true);
  });

  it('rejects non-numeric values', () => {
    const errors = validateParams({ ...DEFAULT_PARAMS, chamberDiameter: 'big' as any });
    expect(errors.some(e => e.field === 'chamberDiameter')).toBe(true);
  });

  it('rejects out-of-range values', () => {
    const errors = validateParams({ ...DEFAULT_PARAMS, chamberDiameter: 100 });
    expect(errors.some(e => e.field === 'chamberDiameter')).toBe(true);
  });

  it('rejects throat >= chamber diameter', () => {
    const errors = validateParams({ ...DEFAULT_PARAMS, nozzleThroatDiameter: 0.5, chamberDiameter: 0.4 });
    expect(errors.some(e => e.field === 'nozzleThroatDiameter')).toBe(true);
  });

  it('rejects unknown propellant type', () => {
    const errors = validateParams({ ...DEFAULT_PARAMS, propellantType: 'Magic' as any });
    expect(errors.some(e => e.field === 'propellantType')).toBe(true);
  });

  it('rejects NaN values', () => {
    const errors = validateParams({ ...DEFAULT_PARAMS, chamberPressure: NaN });
    expect(errors.some(e => e.field === 'chamberPressure')).toBe(true);
  });

  it('rejects Infinity values', () => {
    const errors = validateParams({ ...DEFAULT_PARAMS, fuelMass: Infinity });
    expect(errors.some(e => e.field === 'fuelMass')).toBe(true);
  });
});

describe('sanitizeParams', () => {
  it('returns default params when given empty object', () => {
    const result = sanitizeParams({}, DEFAULT_PARAMS);
    expect(result).toEqual(DEFAULT_PARAMS);
  });

  it('clamps out-of-range values to valid range', () => {
    const result = sanitizeParams({ chamberDiameter: 999, chamberPressure: -5 }, DEFAULT_PARAMS);
    expect(result.chamberDiameter).toBeLessThanOrEqual(3.0);
    expect(result.chamberPressure).toBeGreaterThanOrEqual(0.5);
  });

  it('preserves valid values', () => {
    const result = sanitizeParams({ chamberDiameter: 0.5 }, DEFAULT_PARAMS);
    expect(result.chamberDiameter).toBe(0.5);
  });

  it('preserves valid propellant type', () => {
    const result = sanitizeParams({ propellantType: 'LOX/LH2' }, DEFAULT_PARAMS);
    expect(result.propellantType).toBe('LOX/LH2');
  });

  it('ignores invalid propellant type', () => {
    const result = sanitizeParams({ propellantType: 'Nuclear' as any }, DEFAULT_PARAMS);
    expect(result.propellantType).toBe(DEFAULT_PARAMS.propellantType);
  });
});

describe('safeDivide', () => {
  it('performs normal division', () => {
    expect(safeDivide(10, 2)).toBe(5);
  });

  it('returns fallback for division by zero', () => {
    expect(safeDivide(10, 0)).toBe(0);
    expect(safeDivide(10, 0, -1)).toBe(-1);
  });

  it('returns fallback for NaN inputs', () => {
    expect(safeDivide(NaN, 5)).toBe(0);
  });

  it('returns fallback for Infinity inputs', () => {
    expect(safeDivide(Infinity, 5)).toBe(0);
  });
});
