import { NextRequest, NextResponse } from 'next/server';
import { checkInactivityAndRecommend } from '@/lib/vertexai';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userProgram, lastWorkoutDate, daysSinceLastWorkout, userProfile } =
      body;

    if (
      !userProgram ||
      !lastWorkoutDate ||
      daysSinceLastWorkout === undefined ||
      !userProfile
    ) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    const result = await checkInactivityAndRecommend(
      userProgram,
      new Date(lastWorkoutDate),
      daysSinceLastWorkout,
      userProfile
    );

    if (result.success) {
      return NextResponse.json(result.data);
    } else {
      return NextResponse.json(
        { error: result.error || 'Failed to process inactivity check' },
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
