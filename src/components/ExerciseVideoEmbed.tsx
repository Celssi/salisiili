'use client';

import { AspectRatio, Box, Flex, Icon, Text } from '@chakra-ui/react';
import { Play } from 'lucide-react';
import { getYouTubeVideoId, isYouTubeUrl } from '@/lib/youtube';

const YOUTUBE_EMBED_SANDBOX =
  'allow-scripts allow-same-origin allow-presentation allow-popups';

export interface ExerciseVideoEmbedProps {
  videoUrl?: string | null;
  title: string;
  emptyLabel?: string;
}

export function ExerciseVideoEmbed({
  videoUrl,
  title,
  emptyLabel = 'Video tulossa pian',
}: ExerciseVideoEmbedProps) {
  return (
    <AspectRatio ratio={16 / 9}>
      <Box bg="gray.100" borderRadius="md" position="relative">
        {videoUrl ? (
          isYouTubeUrl(videoUrl) ? (
            <iframe
              src={`https://www.youtube.com/embed/${getYouTubeVideoId(videoUrl)}`}
              title={title}
              sandbox={YOUTUBE_EMBED_SANDBOX}
              style={{
                width: '100%',
                height: '100%',
                borderRadius: '6px',
                border: 'none',
              }}
            />
          ) : (
            <video
              src={videoUrl}
              controls
              aria-label={title}
              style={{
                width: '100%',
                height: '100%',
                borderRadius: '6px',
              }}
            >
              <track kind="captions" srcLang="fi" label="Suomi" />
              Selaimesi ei tue videotoistoa.
            </video>
          )
        ) : (
          <Flex
            align="center"
            justify="center"
            direction="column"
            color="gray.500"
            h="100%"
          >
            <Icon as={Play} boxSize={12} mb={2} />
            <Text>{emptyLabel}</Text>
          </Flex>
        )}
      </Box>
    </AspectRatio>
  );
}
