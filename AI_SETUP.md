# AI Features Setup Instructions

This document explains how to set up the AI features in your workout application.

## Prerequisites

1. **Google Cloud Project** with Vertex AI API enabled
2. **Service Account** with Vertex AI permissions
3. **Service Account Key** (JSON file)

## Environment Variables

Create a `.env.local` file in the project root with the following variables:

```env
# Google Cloud & Vertex AI Configuration
GOOGLE_APPLICATION_CREDENTIALS=./gcp-key.json
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-actual-project-id
```

## Setup Steps

### 1. Enable Vertex AI API

```bash
gcloud services enable aiplatform.googleapis.com
```

### 2. Create Service Account

```bash
gcloud iam service-accounts create vertex-ai-service \
    --description="Service account for Vertex AI" \
    --display-name="Vertex AI Service"
```

### 3. Grant Permissions

```bash
gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
    --member="serviceAccount:vertex-ai-service@YOUR_PROJECT_ID.iam.gserviceaccount.com" \
    --role="roles/aiplatform.user"
```

### 4. Create and Download Key

```bash
gcloud iam service-accounts keys create gcp-key.json \
    --iam-account=vertex-ai-service@YOUR_PROJECT_ID.iam.gserviceaccount.com
```

### 5. Place Key File

Place the downloaded `gcp-key.json` file in your project root directory (same level as package.json).

## AI Features Included

### 1. AI Workout Template Builder

- **Location**: `AIWorkoutBuilder` component
- **Function**: Creates personalized workout programs based on user goals
- **API**: `/api/ai/generate-program`

### 2. Weekly AI Check-in

- **Location**: `AIWeeklyCheckIn` component
- **Function**: Reviews weekly progress and adjusts program
- **API**: `/api/ai/weekly-checkin`

### 3. Inactivity Detection

- **Location**: Integrated in `AIWeeklyCheckIn`
- **Function**: Detects workout gaps and suggests weight adjustments
- **API**: `/api/ai/inactivity-check`

### 4. Manual Template Editing

- **Location**: `WorkoutTemplateEditor` component
- **Function**: Allows manual editing of AI-generated or any workout templates

## Usage

### Creating an AI Workout Program

1. Go to the workout program section
2. Click "Luo AI-ohjelma" (Create AI Program)
3. Fill out the multi-step form with your fitness goals
4. AI will generate a personalized program

### Weekly Check-ins

1. AI automatically detects when check-ins are due
2. Answer questions about difficulty, enjoyment, energy, and progress
3. AI provides specific recommendations and updates your program

### Inactivity Handling

1. AI detects when you haven't worked out for 7+ days
2. Suggests weight reductions based on inactivity duration
3. Provides motivational messages to help you get back on track

### Manual Editing

1. Click "Muokkaa" (Edit) on any workout program card
2. Add, remove, or modify exercises
3. Adjust sets, reps, weights, and rest times
4. Changes are saved immediately

## Troubleshooting

### Common Issues

1. **"No active workout program found"**
   - Create a workout program first using AI or manual creation

2. **"Failed to generate workout template"**
   - Check your Google Cloud credentials
   - Ensure Vertex AI API is enabled
   - Verify service account permissions

3. **"Internal server error"**
   - Check server logs for detailed error messages
   - Verify environment variables are set correctly

### Testing AI Features

You can test the AI functionality by:

1. Creating a sample user profile with fitness goals
2. Generating an AI workout program
3. Simulating a week of workouts
4. Triggering the weekly check-in feature

## API Endpoints

- `POST /api/ai/generate-program` - Generate workout template
- `POST /api/ai/weekly-checkin` - Process weekly check-in
- `POST /api/ai/inactivity-check` - Handle inactivity recommendations

## Data Flow

1. **User Input** → Fitness goals, preferences, limitations
2. **AI Processing** → Vertex AI Gemini analyzes input and creates recommendations
3. **Database Update** → Programs and recommendations saved to Firestore
4. **User Feedback** → Weekly check-ins provide continuous improvement data
5. **Adaptive Learning** → AI adjusts programs based on progress and feedback

## Security Notes

- Service account keys should never be committed to version control
- Add `gcp-key.json` to your `.gitignore` file
- Use IAM roles with minimal required permissions
- Consider using workload identity in production environments
