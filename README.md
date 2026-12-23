# Salisiili - Gym Tracker App

A personal gym tracking application built with Next.js, Firebase, and Chakra UI. Track your workouts, monitor progress, and stay motivated with your fitness journey.

## Features

- 🏋️ **Workout Tracking**: Log exercises, sets, reps, and weights
- 📊 **Progress Analytics**: Visual charts showing weight progression per exercise
- 📅 **Calendar View**: Monthly and weekly workout calendar with activity overview
- ⏱️ **Rest Timer**: Built-in timer to track rest periods between sets
- 🎯 **Personal Records**: Track your best lifts and achievements
- ⚙️ **Profile Settings**: Customize default sets, reps, and weekly gym frequency
- 📱 **PWA Support**: Install as mobile app with offline capabilities
- 🔐 **Secure Authentication**: Google sign-in with allowed user list
- 📈 **Exercise Stats**: Comprehensive statistics and workout history

## Getting Started

### Prerequisites

- Node.js 18 or later
- Firebase project with Authentication and Firestore enabled
- Firebase CLI: `npm install -g firebase-tools`
- Google Cloud account (for deployment)

### Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd salisiili
```

2. Install dependencies:

```bash
npm install
```

3. Configure Firebase:
   - Update the Firebase configuration in `src/lib/firebase.ts`
   - Enable Google Authentication in Firebase Console
   - Set up Firestore database
   - Deploy Firestore security rules: `firebase deploy --only firestore:rules`

4. Update allowed email addresses:
   - Set `NEXT_PUBLIC_ALLOWED_EMAILS` in `.env` (comma-separated emails)
   - Run `npm run sync-firestore-rules` to update Firestore rules
   - Deploy rules: `firebase deploy --only firestore:rules`

5. Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

### Setting up Firestore Security Rules

To secure your gym data, deploy the Firestore security rules:

1. Login to Firebase CLI:

```bash
firebase login
```

2. Initialize Firebase in your project (if not already done):

```bash
firebase init firestore
```

3. Sync allowed emails from .env and deploy the security rules:

```bash
npm run sync-firestore-rules
firebase deploy --only firestore:rules
```

**Note:** When adding new users, update `NEXT_PUBLIC_ALLOWED_EMAILS` in `.env`, run `sync-firestore-rules`, then deploy.

The security rules are configured to:

- Only allow access to users with specified email addresses
- Users can only access their own workout data
- Secure read/write permissions for personal fitness data

## App Structure

### Views

- **Workout View**: Active workout logging with exercise selection, set tracking, and rest timer
- **Calendar View**: Monthly and weekly calendar showing workout history and quick stats
- **Stats View**: Progress charts, personal records, and detailed analytics
- **Profile View**: User settings for gym frequency, default sets/reps, history export, and account data deletion

### Key Features

#### Workout Tracking

- Select from predefined exercises or add custom ones
- Real-time set tracking with weight and rep logging
- Automatic rest timer between sets
- Target weight suggestions based on previous workouts

#### Progress Analytics

- Weight progression charts per exercise
- Personal record tracking
- Workout frequency analysis
- Volume and intensity metrics

#### Calendar Integration

- Monthly and weekly workout views
- Quick workout summaries
- Activity streaks and patterns
- Goal tracking against weekly frequency targets

## Deployment

### Google Cloud Run

1. Build the Docker image:

```bash
docker build -t salisiili .
```

2. Tag and push to Google Container Registry:

```bash
docker tag salisiili gcr.io/YOUR_PROJECT_ID/salisiili
docker push gcr.io/YOUR_PROJECT_ID/salisiili
```

3. Deploy to Cloud Run:

```bash
gcloud run deploy salisiili \
  --image gcr.io/YOUR_PROJECT_ID/salisiili \
  --platform managed \
  --region YOUR_REGION \
  --allow-unauthenticated
```

## Architecture

### Frontend

- **Next.js 16**: React framework with App Router
- **Chakra UI 3**: Component library for clean, accessible UI
- **Date-fns**: Date manipulation and formatting
- **PWA**: Progressive Web App with service worker
- **TypeScript**: Type-safe development

### Backend

- **Firebase Auth**: Google authentication with user allowlist
- **Firestore**: Real-time database for workout data
- **Firebase Hosting**: Static site hosting (optional)

### Data Structure

```
Users: { email, preferences, gym frequency }
Workouts: { user, date, exercises[], duration, completed }
ExerciseStats: { user, exercise, maxWeight, lastWeight, progress }
```

### Deployment

- **Docker**: Containerized application
- **Google Cloud Run**: Serverless deployment platform
- **Firebase**: Authentication and database services

## Project Structure

```
src/
├── app/                    # Next.js app router
│   ├── layout.tsx         # App layout and metadata
│   └── page.tsx           # Main app page
├── components/             # React components
│   ├── AppHeader.tsx      # Navigation header
│   ├── CalendarView.tsx   # Workout calendar
│   ├── LoginPage.tsx      # Authentication page
│   ├── ProfileView.tsx    # User profile settings
│   ├── StatsView.tsx      # Progress analytics
│   └── WorkoutView.tsx    # Workout logging
├── context/               # React contexts
│   └── AuthContext.tsx    # Authentication state
├── hooks/                 # Custom hooks
│   ├── useKeyboardAware.ts # Mobile keyboard handling
│   └── usePWA.ts         # PWA installation
├── lib/                   # Utility libraries
│   ├── firebase.ts       # Firebase configuration
│   └── firestore.ts      # Database operations
└── types/                 # TypeScript definitions
    └── index.ts          # App-wide types
```

## Usage

1. **Sign In**: Use Google authentication to access the app
2. **Start Workout**: Navigate to the Workout view and begin a new session
3. **Add Exercises**: Select exercises from the predefined list
4. **Log Sets**: Enter reps and weight for each set, mark complete when done
5. **Rest Timer**: Use the automatic rest timer between sets
6. **View Progress**: Check the Stats view for progress charts and records
7. **Plan Workouts**: Use the Calendar view to see workout history and plan ahead
8. **Customize Settings**: Adjust preferences in the Profile view
9. **Export or delete data**: Vie treenihistoria CSV- tai JSON-tiedostona, tai poista omat treenit, ohjelmat ja tilastot profiilista

## Contributing

This project is intended for personal use. If you'd like to contribute:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is private and intended for personal use only.
