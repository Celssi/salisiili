import { NextRequest, NextResponse } from 'next/server';
import { weeklyCheckIn } from '@/lib/vertexai';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userGoals, currentProgram, recentWorkouts, userFeedback } = body;

    if (!userGoals || !currentProgram || !userFeedback) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    const result = await weeklyCheckIn(
      userGoals,
      currentProgram,
      recentWorkouts || [],
      userFeedback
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
