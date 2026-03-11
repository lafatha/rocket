import { NextRequest, NextResponse } from 'next/server';
import { EngineParameters, DEFAULT_PARAMS } from '@/types/engine';
import { computePerformance, generateThrustCurve } from '@/lib/physics';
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
    const performance = computePerformance(params);
    const thrustCurve = generateThrustCurve(params, 100);

    return NextResponse.json({
      performance,
      thrustCurve,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Simulation error:', error);
    return NextResponse.json(
      { error: `Simulation failed: ${(error as Error).message}` },
      { status: 500 }
    );
  }
}
