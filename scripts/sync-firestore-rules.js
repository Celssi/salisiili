#!/usr/bin/env node

/**
 * Syncs allowed emails from .env to firestore.rules.
 * Run this before `firebase deploy --only firestore:rules` when adding new users.
 *
 * Usage: node scripts/sync-firestore-rules.js
 *
 * Reads NEXT_PUBLIC_ALLOWED_EMAILS from .env or process.env.
 */

const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env');
const rulesPath = path.join(__dirname, '..', 'firestore.rules');

// Load .env if it exists
try {
  const envContent = fs.readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const match = line.match(/^NEXT_PUBLIC_ALLOWED_EMAILS=(.+)$/);
    if (match) {
      const value = match[1].trim().replace(/^["']|["']$/g, '');
      process.env.NEXT_PUBLIC_ALLOWED_EMAILS = value;
      break;
    }
  }
} catch {
  // .env may not exist
}

const allowedEmailsEnv = process.env.NEXT_PUBLIC_ALLOWED_EMAILS;
const allowedEmails = (allowedEmailsEnv ?? '')
  .split(',')
  .map(e => e.trim())
  .filter(Boolean);
if (allowedEmails.length === 0) {
  console.error('Set NEXT_PUBLIC_ALLOWED_EMAILS in .env or the environment');
  process.exit(1);
}

const emailsList = allowedEmails.map(e => `        '${e}'`).join(',\n');

const rulesTemplate = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Helper function to check if user is authenticated and allowed
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function isAllowedUser() {
      return request.auth.token.email in [
${emailsList}
      ];
    }
    
    // Users collection - users can only read/write their own document
    match /users/{email} {
      allow read, write: if isAuthenticated() && isAllowedUser() && request.auth.token.email == email;
    }
    
    // Workouts collection - users can only access their own workouts
    match /workouts/{workoutId} {
      allow read, write: if isAuthenticated() && isAllowedUser() && 
        resource.data.userId == request.auth.token.email;
      
      // Allow creating workouts
      allow create: if isAuthenticated() && isAllowedUser() && 
        request.resource.data.userId == request.auth.token.email;
    }
    
    // Exercise stats collection - users can only access their own stats
    match /exercise_stats/{statsId} {
      // Allow reading and listing stats only for own data
      allow read, list: if isAuthenticated() && isAllowedUser() && resource.data.userId == request.auth.token.email;
      
      // Allow writing existing stats - ensure user owns the data
      allow write: if isAuthenticated() && isAllowedUser() && 
        resource.data.userId == request.auth.token.email;
      
      // Allow creating stats - ensure user creates for themselves
      allow create: if isAuthenticated() && isAllowedUser() && 
        request.resource.data.userId == request.auth.token.email;
    }
    
    // Exercises collection - read-only for all authenticated users
    match /exercises/{exerciseId} {
      allow read: if isAuthenticated() && isAllowedUser();
    }
    
    // Workout programs collection - users can only access their own programs
    match /workout_programs/{programId} {
      // Allow reading programs
      allow read: if isAuthenticated() && isAllowedUser() && 
        resource.data.userId == request.auth.token.email;
      
      // Allow updating programs - check both existing and new data belongs to user
      allow update: if isAuthenticated() && isAllowedUser() && 
        resource.data.userId == request.auth.token.email &&
        request.resource.data.userId == request.auth.token.email;
      
      // Allow creating programs
      allow create: if isAuthenticated() && isAllowedUser() && 
        request.resource.data.userId == request.auth.token.email;
      
      // Allow deleting programs
      allow delete: if isAuthenticated() && isAllowedUser() && 
        resource.data.userId == request.auth.token.email;
    }
  }
}
`;

try {
  fs.writeFileSync(rulesPath, rulesTemplate, 'utf8');
  console.log(
    `✅ Updated firestore.rules with ${allowedEmails.length} allowed emails`
  );
  console.log('   Emails:', allowedEmails.join(', '));
  console.log('   Run: firebase deploy --only firestore:rules');
} catch (error) {
  console.error('❌ Error syncing firestore rules:', error.message);
  process.exit(1);
}
