import { NextRequest, NextResponse } from 'next/server';
import { generateWorkoutTemplate, UserGoals } from '@/lib/vertexai';
import { verifyApiAuth } from '@/lib/apiAuth';

export async function POST(request: NextRequest) {
  const authResult = await verifyApiAuth(request);
  if (!authResult.success) return authResult.response;

  try {
    const body = await request.json();
    const { userGoals, currentStats } = body as {
      userGoals: UserGoals;
      currentStats?: unknown;
    };

    if (!userGoals) {
      return NextResponse.json(
        { error: 'User goals are required' },
        { status: 400 }
      );
    }

    const result = await generateWorkoutTemplate(userGoals, currentStats);

    if (result.success) {
      return NextResponse.json(result.data);
    } else {
      console.error('Workout generation failed:', result.error);
      return NextResponse.json(
        { error: result.error || 'Failed to generate workout template' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
