import { NextRequest, NextResponse } from 'next/server';
import { generateWorkoutTemplate, UserGoals } from '@/lib/vertexai';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userGoals, currentStats } = body as {
      userGoals: UserGoals;
      currentStats?: any;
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
