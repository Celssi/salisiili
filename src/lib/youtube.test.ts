import { describe, expect, it } from 'vitest';
import { DEFAULT_EXERCISES } from '@/types';
import {
  getExerciseVideoSource,
  getYouTubeVideoId,
  hasPlayableExerciseVideo,
  isBlankVideoUrl,
  toYouTubeWatchUrl,
} from '@/lib/youtube';

const GUIDE_VIDEOS_BY_FINNISH_NAME: Record<string, string> = {
  'Alatalja V-kahvalla': 'sP_4vybjVJs',
  'Deficit maastaveto': 'X-uKkAukJVA',
  Etukyykky: 'v-mQm_droHg',
  'Hack-kyykky': '4cxt_Tldugw',
  'Kierrot taljassa': 'pAplQXk3dkU',
  'Loitonnukset laitteessa': '2b97cvyH9sE',
  Maastaveto: 'XxWcirHIwVo',
  'Pohjenousut istuen': 'esdQSIxteQg',
  'Pohjenousut jalkaprässissä': '-qsRtp_PbVM',
  'Pohjenousut Smith-laitteessa': 'hh5516HCu4k',
  'Polven koukistus istuen': 'ELOCsoDSmrg',
  'Polven ojennus': 'ljO4jkwv8wQ',
  'Pullover taljassa suoralla kahvalla, 1.5 toistot': 'G9uNaXGTJ4w',
  'Romanialainen maastaveto': '5zmlnbWb-g4',
  Takakyykky: 'my0tLDaWyDU',
  'Vatsarutistus laitteessa': '_O1xunCfYEM',
  'Vatsarutistus taljassa': 'HhXl6NAxUAo',
  'Vatsarutistus vatsapenkissä': 'FRzQXeN1hro',
  'Yhden jalan jalkaprässi': 'x4vaHXRfKrg',
  'Yhden jalan polven koukistus istuen': 'N6FVnaasdq0',
  'Yhden jalan polven ojennus': 'I1F58vIjbvc',
  'Yhden käden kulmasoutu käsipainolla': 'gfUg6qWohTk',
  'Ylätalja V-kahvalla': 'O94yEoGXtBY',
  'Ylätalja vastaotteella': 'VprlTxpB1rk',
  'Ojentaja niskan takaa käsipainolla': '-Vyt2QdsR7E',
};

describe('getYouTubeVideoId', () => {
  it('extracts IDs from common YouTube URL shapes', () => {
    expect(
      getYouTubeVideoId('https://www.youtube.com/watch?v=XxWcirHIwVo')
    ).toBe('XxWcirHIwVo');
    expect(getYouTubeVideoId('https://youtu.be/XxWcirHIwVo')).toBe(
      'XxWcirHIwVo'
    );
    expect(getYouTubeVideoId('https://www.youtube.com/embed/XxWcirHIwVo')).toBe(
      'XxWcirHIwVo'
    );
    expect(
      getYouTubeVideoId('https://www.youtube.com/shorts/IOc3Eo5pmPE')
    ).toBe('IOc3Eo5pmPE');
    expect(getYouTubeVideoId('XxWcirHIwVo')).toBe('XxWcirHIwVo');
  });

  it('keeps IDs that start with a dash or underscore', () => {
    expect(
      getYouTubeVideoId('https://www.youtube.com/watch?v=-Vyt2QdsR7E')
    ).toBe('-Vyt2QdsR7E');
    expect(
      getYouTubeVideoId('https://www.youtube.com/watch?v=-qsRtp_PbVM')
    ).toBe('-qsRtp_PbVM');
    expect(
      getYouTubeVideoId('https://www.youtube.com/watch?v=_O1xunCfYEM')
    ).toBe('_O1xunCfYEM');
  });

  it('rejects null, empty, and embed/null URLs', () => {
    expect(getYouTubeVideoId(null)).toBeNull();
    expect(getYouTubeVideoId(undefined)).toBeNull();
    expect(getYouTubeVideoId('')).toBeNull();
    expect(getYouTubeVideoId('   ')).toBeNull();
    expect(getYouTubeVideoId('null')).toBeNull();
    expect(getYouTubeVideoId('https://www.youtube.com/embed/null')).toBeNull();
    expect(
      getYouTubeVideoId('https://www.youtube.com/watch?v=null')
    ).toBeNull();
  });
});

describe('getExerciseVideoSource', () => {
  it('embeds a valid YouTube ID and never interpolates the string null', () => {
    expect(
      getExerciseVideoSource('https://www.youtube.com/watch?v=-Vyt2QdsR7E')
    ).toEqual({ type: 'youtube', videoId: '-Vyt2QdsR7E' });
    expect(
      getExerciseVideoSource('https://www.youtube.com/embed/null')
    ).toEqual({ type: 'empty' });
    expect(getExerciseVideoSource('null')).toEqual({ type: 'empty' });
    expect(getExerciseVideoSource('')).toEqual({ type: 'empty' });
  });

  it('keeps non-YouTube file URLs playable', () => {
    expect(getExerciseVideoSource('https://cdn.example.com/guide.mp4')).toEqual(
      {
        type: 'file',
        url: 'https://cdn.example.com/guide.mp4',
      }
    );
  });
});

describe('blank and playable helpers', () => {
  it('treats null-like values as blank', () => {
    expect(isBlankVideoUrl(null)).toBe(true);
    expect(isBlankVideoUrl('null')).toBe(true);
    expect(isBlankVideoUrl('undefined')).toBe(true);
    expect(isBlankVideoUrl('https://www.youtube.com/watch?v=XxWcirHIwVo')).toBe(
      false
    );
  });

  it('reports playable videos only when a source can actually render', () => {
    expect(hasPlayableExerciseVideo('https://www.youtube.com/embed/null')).toBe(
      false
    );
    expect(
      hasPlayableExerciseVideo('https://www.youtube.com/watch?v=XxWcirHIwVo')
    ).toBe(true);
  });
});

describe('DEFAULT_EXERCISES guide videos', () => {
  it('stores every mapped Finnish exercise with a playable YouTube ID', () => {
    for (const [name, videoId] of Object.entries(
      GUIDE_VIDEOS_BY_FINNISH_NAME
    )) {
      const exercise = DEFAULT_EXERCISES.find(item => item.name === name);
      expect(exercise, `missing catalog exercise: ${name}`).toBeDefined();
      expect(getYouTubeVideoId(exercise?.videoUrl)).toBe(videoId);
      expect(exercise?.videoUrl).toBe(toYouTubeWatchUrl(videoId));
    }
  });

  it('does not keep the broken shorts URL for overhead triceps', () => {
    const exercise = DEFAULT_EXERCISES.find(
      item => item.name === 'Ojentaja niskan takaa käsipainolla'
    );
    expect(exercise?.videoUrl).not.toContain('/shorts/');
    expect(exercise?.videoUrl).not.toContain('IOc3Eo5pmPE');
    expect(getYouTubeVideoId(exercise?.videoUrl)).toBe('-Vyt2QdsR7E');
  });
});
