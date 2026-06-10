import { NextRequest, NextResponse } from 'next/server';
import { getAuth } from 'firebase-admin/auth';
import { getApps, initializeApp, getApp, App } from 'firebase-admin/app';

const allowedEmailsEnv = process.env.NEXT_PUBLIC_ALLOWED_EMAILS;
const ALLOWED_EMAILS: string[] = allowedEmailsEnv
  ? allowedEmailsEnv.split(',').flatMap(e => {
      const trimmed = e.trim();
      return trimmed ? [trimmed] : [];
    })
  : ['lauri.mukkala.fi@gmail.com', 'henna.ahlqvist@gmail.com'];

function getAdminApp(): App {
  if (getApps().length === 0) {
    const projectId =
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'salisiili';
    initializeApp({ projectId });
  }
  return getApp();
}

const auth = getAuth(getAdminApp());

export interface AuthResult {
  email: string;
  uid: string;
}

export async function verifyApiAuth(
  request: NextRequest
): Promise<
  | { success: true; user: AuthResult }
  | { success: false; response: NextResponse }
> {
  const authHeader = request.headers.get('Authorization');
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return {
      success: false,
      response: NextResponse.json(
        { error: 'Unauthorized: Missing or invalid token' },
        { status: 401 }
      ),
    };
  }

  try {
    const decodedToken = await auth.verifyIdToken(token);
    const email = decodedToken.email;

    if (!email || !ALLOWED_EMAILS.includes(email)) {
      return {
        success: false,
        response: NextResponse.json(
          { error: 'Forbidden: Access denied' },
          { status: 403 }
        ),
      };
    }

    return {
      success: true,
      user: { email, uid: decodedToken.uid },
    };
  } catch {
    return {
      success: false,
      response: NextResponse.json(
        { error: 'Unauthorized: Invalid token' },
        { status: 401 }
      ),
    };
  }
}
