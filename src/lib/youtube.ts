const YOUTUBE_VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;
const YOUTUBE_ID_IN_URL_PATTERN =
  /(?:youtu\.be\/|youtube\.com\/(?:embed\/|shorts\/|live\/|v\/|.*[?&]v=))([a-zA-Z0-9_-]{11})/;

/** Treat missing, blank, and literal "null"/"undefined" as no video. */
export function isBlankVideoUrl(url?: string | null): boolean {
  if (url == null) return true;
  const trimmed = url.trim();
  return trimmed === '' || trimmed === 'null' || trimmed === 'undefined';
}

/** Extract a valid 11-character YouTube video ID from a watch, embed, shorts, or youtu.be URL. */
export function getYouTubeVideoId(url?: string | null): string | null {
  if (isBlankVideoUrl(url)) return null;

  const trimmed = url!.trim();
  if (YOUTUBE_VIDEO_ID_PATTERN.test(trimmed)) {
    return trimmed;
  }

  const match = trimmed.match(YOUTUBE_ID_IN_URL_PATTERN);
  return match?.[1] ?? null;
}

export function isYouTubeUrl(url: string): boolean {
  return url.includes('youtube.com') || url.includes('youtu.be');
}

export type ExerciseVideoSource =
  | { type: 'youtube'; videoId: string }
  | { type: 'file'; url: string }
  | { type: 'empty' };

/** Decide how an exercise video URL should render. Invalid YouTube IDs stay empty. */
export function getExerciseVideoSource(
  videoUrl?: string | null
): ExerciseVideoSource {
  if (isBlankVideoUrl(videoUrl)) {
    return { type: 'empty' };
  }

  const youtubeId = getYouTubeVideoId(videoUrl);
  if (youtubeId) {
    return { type: 'youtube', videoId: youtubeId };
  }

  if (isYouTubeUrl(videoUrl!)) {
    return { type: 'empty' };
  }

  return { type: 'file', url: videoUrl!.trim() };
}

export function hasPlayableExerciseVideo(videoUrl?: string | null): boolean {
  return getExerciseVideoSource(videoUrl).type !== 'empty';
}

export function toYouTubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}
