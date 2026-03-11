import { computePerformance, generateThrustCurve, computeAssemblyOffsets } from '@/lib/physics';
import { DEFAULT_PARAMS } from '@/types/engine';

describe('computePerformance', () => {
  it('returns valid metrics for default parameters', () => {
    const perf = computePerformance(DEFAULT_PARAMS);

    expect(perf.thrust).toBeGreaterThan(0);
    expect(perf.specificImpulse).toBeGreaterThan(100);
    expect(perf.specificImpulse).toBeLessThan(500);
    expect(perf.exhaustVelocity).toBeGreaterThan(0);
    expect(perf.burnTime).toBeGreaterThan(0);
    expect(perf.deltaV).toBeGreaterThan(0);
    expect(perf.massFlowRate).toBeGreaterThan(0);
    expect(perf.exitMachNumber).toBeGreaterThan(1);
    expect(perf.thrustCoefficient).toBeGreaterThan(1);
    expect(perf.characteristicVelocity).toBeGreaterThan(0);
  });

  it('higher chamber pressure increases thrust', () => {
    const low = computePerformance({ ...DEFAULT_PARAMS, chamberPressure: 3 });
    const high = computePerformance({ ...DEFAULT_PARAMS, chamberPressure: 15 });
    expect(high.thrust).toBeGreaterThan(low.thrust);
  });

  it('higher expansion ratio increases exit Mach number', () => {
    const low = computePerformance({ ...DEFAULT_PARAMS, nozzleExpansionRatio: 4 });
    const high = computePerformance({ ...DEFAULT_PARAMS, nozzleExpansionRatio: 30 });
    expect(high.exitMachNumber).toBeGreaterThan(low.exitMachNumber);
  });

  it('larger throat diameter increases mass flow rate', () => {
    const small = computePerformance({ ...DEFAULT_PARAMS, nozzleThroatDiameter: 0.08 });
    const large = computePerformance({ ...DEFAULT_PARAMS, nozzleThroatDiameter: 0.3 });
    expect(large.massFlowRate).toBeGreaterThan(small.massFlowRate);
  });

  it('does not produce NaN or Infinity values', () => {
    const perf = computePerformance(DEFAULT_PARAMS);
    for (const [key, value] of Object.entries(perf)) {
      expect(isFinite(value)).toBe(true);
      expect(isNaN(value)).toBe(false);
    }
  });

  it('handles edge-case near-zero throat diameter without crashing', () => {
    const params = { ...DEFAULT_PARAMS, nozzleThroatDiameter: 0.01 };
    const perf = computePerformance(params);
    expect(isFinite(perf.thrust)).toBe(true);
  });

  it('throws for unknown propellant type', () => {
    const params = { ...DEFAULT_PARAMS, propellantType: 'Unobtanium' as any };
    expect(() => computePerformance(params)).toThrow('Unknown propellant');
  });

  it('LOX/LH2 has higher Isp than LOX/RP-1', () => {
    const kerolox = computePerformance({ ...DEFAULT_PARAMS, propellantType: 'LOX/RP-1' });
    const hydrolox = computePerformance({ ...DEFAULT_PARAMS, propellantType: 'LOX/LH2' });
    expect(hydrolox.specificImpulse).toBeGreaterThan(kerolox.specificImpulse);
  });
});

describe('generateThrustCurve', () => {
  it('returns expected number of points', () => {
    const curve = generateThrustCurve(DEFAULT_PARAMS, 50);
    expect(curve.length).toBe(51); // 0..50 inclusive
  });

  it('starts at zero thrust (startup ramp)', () => {
    const curve = generateThrustCurve(DEFAULT_PARAMS, 100);
    expect(curve[0].thrust).toBe(0);
  });

  it('ends at zero thrust (shutdown)', () => {
    const curve = generateThrustCurve(DEFAULT_PARAMS, 100);
    expect(curve[curve.length - 1].thrust).toBe(0);
  });

  it('has peak thrust in the middle', () => {
    const curve = generateThrustCurve(DEFAULT_PARAMS, 100);
    const maxThrust = Math.max(...curve.map(p => p.thrust));
    expect(maxThrust).toBeGreaterThan(0);
    // Peak should not be at index 0 or last
    const peakIdx = curve.findIndex(p => p.thrust === maxThrust);
    expect(peakIdx).toBeGreaterThan(0);
    expect(peakIdx).toBeLessThan(curve.length - 1);
  });
});

describe('computeAssemblyOffsets', () => {
  it('stacks components bottom-to-top', () => {
    const offsets = computeAssemblyOffsets(DEFAULT_PARAMS);
    expect(offsets.nozzle[1]).toBeLessThan(offsets.combustionChamber[1]);
    expect(offsets.combustionChamber[1]).toBeLessThan(offsets.injectorPlate[1]);
    expect(offsets.injectorPlate[1]).toBeLessThan(offsets.propellantTank[1]);
  });

  it('returns positive nozzle length', () => {
    const offsets = computeAssemblyOffsets(DEFAULT_PARAMS);
    expect(offsets.nozzleLength).toBeGreaterThan(0);
  });

  it('totalHeight is positive', () => {
    const offsets = computeAssemblyOffsets(DEFAULT_PARAMS);
    expect(offsets.totalHeight).toBeGreaterThan(0);
  });
});
