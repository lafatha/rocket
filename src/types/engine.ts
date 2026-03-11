// Core types for the rocket engine design simulator

export interface EngineParameters {
  // Combustion Chamber
  chamberDiameter: number;     // meters
  chamberLength: number;       // meters
  chamberPressure: number;     // MPa
  chamberWallThickness: number; // meters

  // Nozzle
  nozzleThroatDiameter: number; // meters
  nozzleExpansionRatio: number; // exit area / throat area
  nozzleLength: number;         // meters (auto-calculated if 0)

  // Injector
  injectorCount: number;        // number of injector holes
  injectorDiameter: number;     // meters (plate diameter)

  // Propellant
  propellantType: 'LOX/RP-1' | 'LOX/LH2' | 'N2O4/UDMH' | 'Solid';
  fuelMass: number;             // kg
  oxidizer_fuel_ratio: number;  // O/F ratio

  // Tank
  tankDiameter: number;         // meters
  tankLength: number;           // meters
}

export interface PerformanceMetrics {
  thrust: number;               // Newtons
  specificImpulse: number;      // seconds
  exhaustVelocity: number;      // m/s
  burnTime: number;             // seconds
  deltaV: number;               // m/s
  massFlowRate: number;         // kg/s
  exitPressure: number;         // Pa
  exitMachNumber: number;       // dimensionless
  thrustCoefficient: number;    // dimensionless
  characteristicVelocity: number; // m/s
}

export interface AIOptimizationResult {
  recommendedParams: Partial<EngineParameters>;
  predictedPerformance: PerformanceMetrics;
  confidence: number;
  suggestions: string[];
}

export interface AssemblyOffsets {
  combustionChamber: [number, number, number];
  nozzle: [number, number, number];
  injectorPlate: [number, number, number];
  propellantTank: [number, number, number];
}

export const DEFAULT_PARAMS: EngineParameters = {
  chamberDiameter: 0.4,
  chamberLength: 0.6,
  chamberPressure: 7.0,
  chamberWallThickness: 0.015,
  nozzleThroatDiameter: 0.15,
  nozzleExpansionRatio: 8,
  nozzleLength: 0,
  injectorCount: 19,
  injectorDiameter: 0.38,
  propellantType: 'LOX/RP-1',
  fuelMass: 500,
  oxidizer_fuel_ratio: 2.56,
  tankDiameter: 0.5,
  tankLength: 1.2,
};

// Propellant thermochemical properties
export const PROPELLANT_DATA: Record<string, {
  gamma: number;           // ratio of specific heats
  molecularWeight: number; // g/mol
  combustionTemp: number;  // K
  density: number;         // kg/m³ (average)
  color: string;           // visualization color
}> = {
  'LOX/RP-1': {
    gamma: 1.24,
    molecularWeight: 23.3,
    combustionTemp: 3670,
    density: 1020,
    color: '#ff6b35',
  },
  'LOX/LH2': {
    gamma: 1.26,
    molecularWeight: 10.0,
    combustionTemp: 3500,
    density: 360,
    color: '#4ecdc4',
  },
  'N2O4/UDMH': {
    gamma: 1.25,
    molecularWeight: 21.5,
    combustionTemp: 3400,
    density: 1180,
    color: '#ff6347',
  },
  'Solid': {
    gamma: 1.20,
    molecularWeight: 28.0,
    combustionTemp: 3200,
    density: 1750,
    color: '#ffa500',
  },
};
