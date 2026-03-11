import { evaluateConstraints, wouldCauseFailure, findWeakestConstraint } from '@/lib/constraints';
import { DEFAULT_PARAMS } from '@/types/engine';

describe('evaluateConstraints', () => {
  it('returns no critical violations for default params', () => {
    const violations = evaluateConstraints(DEFAULT_PARAMS);
    const critical = violations.filter(v => v.severity === 'critical');
    expect(critical).toHaveLength(0);
  });

  it('detects hoop stress violation with extreme pressure', () => {
    const params = { ...DEFAULT_PARAMS, chamberPressure: 25, chamberWallThickness: 0.002 };
    const violations = evaluateConstraints(params);
    expect(violations.some(v => v.id.includes('hoop-stress'))).toBe(true);
  });

  it('detects low contraction ratio', () => {
    const params = { ...DEFAULT_PARAMS, nozzleThroatDiameter: 0.38 }; // close to chamber diameter
    const violations = evaluateConstraints(params);
    expect(violations.some(v => v.id === 'contraction-low')).toBe(true);
  });

  it('detects high expansion ratio warning', () => {
    const params = { ...DEFAULT_PARAMS, nozzleExpansionRatio: 60 };
    const violations = evaluateConstraints(params);
    expect(violations.some(v => v.id === 'expansion-high')).toBe(true);
  });

  it('detects low chamber pressure warning', () => {
    const params = { ...DEFAULT_PARAMS, chamberPressure: 1.0 };
    const violations = evaluateConstraints(params);
    expect(violations.some(v => v.id === 'pressure-low')).toBe(true);
  });

  it('each violation has required fields', () => {
    const params = { ...DEFAULT_PARAMS, chamberPressure: 25, chamberWallThickness: 0.002 };
    const violations = evaluateConstraints(params);
    for (const v of violations) {
      expect(v.id).toBeTruthy();
      expect(v.severity).toMatch(/^(nominal|warning|critical)$/);
      expect(v.parameter).toBeTruthy();
      expect(v.message).toBeTruthy();
      expect(typeof v.currentValue).toBe('number');
      expect(typeof v.limit).toBe('number');
      expect(v.recommendation).toBeTruthy();
    }
  });
});

describe('wouldCauseFailure', () => {
  it('returns false for safe default params', () => {
    expect(wouldCauseFailure(DEFAULT_PARAMS)).toBe(false);
  });

  it('returns true for extreme pressure with thin walls', () => {
    const params = { ...DEFAULT_PARAMS, chamberPressure: 25, chamberWallThickness: 0.002 };
    expect(wouldCauseFailure(params)).toBe(true);
  });
});

describe('findWeakestConstraint', () => {
  it('returns null when no violations', () => {
    expect(findWeakestConstraint([])).toBeNull();
  });

  it('returns critical over warning', () => {
    const violations = evaluateConstraints({
      ...DEFAULT_PARAMS,
      chamberPressure: 25,
      chamberWallThickness: 0.002,
      nozzleExpansionRatio: 60,
    });
    const weakest = findWeakestConstraint(violations);
    expect(weakest).not.toBeNull();
    expect(weakest!.severity).toBe('critical');
  });
});
