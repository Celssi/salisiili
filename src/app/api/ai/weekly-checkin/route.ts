import { NextRequest, NextResponse } from 'next/server';
import { weeklyCheckIn } from '@/lib/vertexai';
import { verifyApiAuth } from '@/lib/apiAuth';

export async function POST(request: NextRequest) {
  const authResult = await verifyApiAuth(request);
  if (!authResult.success) return authResult.response;

  try {
    const body = await request.json();
    const {
      userGoals,
      currentProgram,
      recentWorkouts,
      userFeedback,
      userExerciseStats,
    } = body;

    if (!userGoals || !currentProgram || !userFeedback) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    const statsForPrompt = (userExerciseStats || []).map(
      (s: {
        exerciseId?: string;
        lastWeight?: number;
        maxWeight?: number;
      }) => ({
        exerciseId: s.exerciseId,
        lastWeight: s.lastWeight ?? 0,
        maxWeight: s.maxWeight ?? 0,
      })
    );

    const result = await weeklyCheckIn(
      userGoals,
      currentProgram,
      recentWorkouts || [],
      userFeedback,
      statsForPrompt
    );

    if (result.success) {
      return NextResponse.json(result.data);
    } else {
      return NextResponse.json(
        { error: result.error || 'Failed to process weekly check-in' },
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
