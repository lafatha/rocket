"""
AI Optimization Microservice for Rocket Engine Design Simulator.
Uses scikit-learn regression models trained on synthetic propulsion data.
"""

import json
import sys
import numpy as np
from typing import Dict, Any

try:
    from sklearn.ensemble import GradientBoostingRegressor
    from sklearn.preprocessing import StandardScaler
    HAS_SKLEARN = True
except ImportError:
    HAS_SKLEARN = False


# Propellant properties lookup
PROPELLANT_INDEX = {
    'LOX/RP-1': 0,
    'LOX/LH2': 1,
    'N2O4/UDMH': 2,
    'Solid': 3,
}

PROPELLANT_PROPERTIES = {
    'LOX/RP-1': {'gamma': 1.24, 'mw': 23.3, 'Tc': 3670},
    'LOX/LH2': {'gamma': 1.26, 'mw': 10.0, 'Tc': 3500},
    'N2O4/UDMH': {'gamma': 1.25, 'mw': 21.5, 'Tc': 3400},
    'Solid': {'gamma': 1.20, 'mw': 28.0, 'Tc': 3200},
}


def generate_synthetic_dataset(n_samples: int = 5000) -> tuple:
    """Generate synthetic propulsion dataset for training."""
    np.random.seed(42)

    # Feature ranges based on real engine parameters
    chamber_diameters = np.random.uniform(0.1, 1.5, n_samples)
    chamber_lengths = np.random.uniform(0.2, 2.0, n_samples)
    chamber_pressures = np.random.uniform(2.0, 25.0, n_samples)
    throat_diameters = np.random.uniform(0.05, 0.8, n_samples)
    expansion_ratios = np.random.uniform(3, 80, n_samples)
    fuel_masses = np.random.uniform(50, 5000, n_samples)
    of_ratios = np.random.uniform(1.5, 7.0, n_samples)
    propellant_types = np.random.randint(0, 4, n_samples)

    X = np.column_stack([
        chamber_diameters,
        chamber_lengths,
        chamber_pressures,
        throat_diameters,
        expansion_ratios,
        fuel_masses,
        of_ratios,
        propellant_types,
    ])

    # Physics-based target generation (simplified rocket equations)
    R = 8314.46  # J/(kmol·K)
    g0 = 9.80665

    thrusts = []
    isps = []

    for i in range(n_samples):
        prop_idx = int(propellant_types[i])
        prop_name = list(PROPELLANT_PROPERTIES.keys())[prop_idx]
        prop = PROPELLANT_PROPERTIES[prop_name]

        Pc = chamber_pressures[i] * 1e6
        At = np.pi * (throat_diameters[i] / 2) ** 2
        gamma = prop['gamma']
        R_spec = R / prop['mw']
        Tc = prop['Tc']

        # Characteristic velocity
        gp1 = gamma + 1
        gm1 = gamma - 1
        c_star = np.sqrt(gamma * R_spec * Tc) / (gamma * np.sqrt((2 / gp1) ** (gp1 / gm1)))

        # Simplified thrust coefficient
        Cf = gamma * np.sqrt((2 / gm1) * (2 / gp1) ** (gp1 / gm1)) * 0.9 + \
             0.1 * np.log(expansion_ratios[i])

        thrust = Cf * Pc * At
        mdot = Pc * At / c_star
        isp = thrust / (mdot * g0) if mdot > 0 else 0

        # Add noise
        thrust *= (1 + np.random.normal(0, 0.03))
        isp *= (1 + np.random.normal(0, 0.02))

        thrusts.append(thrust)
        isps.append(isp)

    y_thrust = np.array(thrusts)
    y_isp = np.array(isps)

    return X, y_thrust, y_isp


def train_models():
    """Train gradient boosting models on synthetic data."""
    X, y_thrust, y_isp = generate_synthetic_dataset()

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    thrust_model = GradientBoostingRegressor(
        n_estimators=100, max_depth=5, learning_rate=0.1, random_state=42
    )
    thrust_model.fit(X_scaled, y_thrust)

    isp_model = GradientBoostingRegressor(
        n_estimators=100, max_depth=5, learning_rate=0.1, random_state=42
    )
    isp_model.fit(X_scaled, y_isp)

    return scaler, thrust_model, isp_model


def predict(params: Dict[str, Any], scaler, thrust_model, isp_model) -> Dict[str, float]:
    """Predict performance metrics for given engine parameters."""
    prop_idx = PROPELLANT_INDEX.get(params.get('propellantType', 'LOX/RP-1'), 0)

    features = np.array([[
        params['chamberDiameter'],
        params['chamberLength'],
        params['chamberPressure'],
        params['nozzleThroatDiameter'],
        params['nozzleExpansionRatio'],
        params['fuelMass'],
        params['oxidizer_fuel_ratio'],
        prop_idx,
    ]])

    X_scaled = scaler.transform(features)
    thrust = float(thrust_model.predict(X_scaled)[0])
    isp = float(isp_model.predict(X_scaled)[0])

    return {
        'thrust': max(0, thrust),
        'specificImpulse': max(0, isp),
        'exhaustVelocity': isp * 9.80665,
        'confidence': 0.85,
    }


def main():
    """CLI interface for predictions. Reads JSON from stdin."""
    if not HAS_SKLEARN:
        # Fallback: simple analytical prediction
        params = json.loads(sys.stdin.read())
        R = 8314.46
        g0 = 9.80665
        prop = PROPELLANT_PROPERTIES.get(params.get('propellantType', 'LOX/RP-1'))
        Pc = params['chamberPressure'] * 1e6
        At = 3.14159 * (params['nozzleThroatDiameter'] / 2) ** 2
        gamma = prop['gamma']
        R_spec = R / prop['mw']
        Tc = prop['Tc']
        gp1 = gamma + 1
        gm1 = gamma - 1
        c_star = (gamma * R_spec * Tc) ** 0.5 / (gamma * ((2 / gp1) ** (gp1 / gm1)) ** 0.5)
        Cf = 1.5 + 0.1 * np.log(params['nozzleExpansionRatio']) if 'numpy' in dir() else 1.7
        thrust = Cf * Pc * At
        isp = c_star * Cf / g0
        result = {
            'thrust': thrust,
            'specificImpulse': isp,
            'exhaustVelocity': isp * g0,
            'confidence': 0.7,
        }
        print(json.dumps(result))
        return

    # Train models (in production, these would be pre-trained and loaded)
    sys.stderr.write("Training models on synthetic data...\n")
    scaler, thrust_model, isp_model = train_models()
    sys.stderr.write("Models trained. Ready for predictions.\n")

    # Read params from stdin
    params = json.loads(sys.stdin.read())
    result = predict(params, scaler, thrust_model, isp_model)
    print(json.dumps(result))


if __name__ == '__main__':
    main()
