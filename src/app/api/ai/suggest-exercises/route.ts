import { NextRequest, NextResponse } from 'next/server';
import { suggestAlternativeExercises } from '@/lib/vertexai';
import { verifyApiAuth } from '@/lib/apiAuth';
import type { Exercise, User } from '@/types';

export async function POST(request: NextRequest) {
  const authResult = await verifyApiAuth(request);
  if (!authResult.success) return authResult.response;

  try {
    const body = await request.json();
    const { exerciseToReplace, userProfile, allExercises } = body;

    if (!exerciseToReplace || !allExercises) {
      return NextResponse.json(
        { error: 'Exercise to replace and available exercises are required' },
        { status: 400 }
      );
    }

    const result = await suggestAlternativeExercises(
      exerciseToReplace as Exercise,
      allExercises as Exercise[],
      userProfile as Partial<User> | undefined
    );

    if (result.success) {
      return NextResponse.json(result.data);
    } else {
      console.error('Exercise suggestion failed:', result.error);
      return NextResponse.json(
        { error: result.error || 'Failed to suggest alternative exercises' },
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
