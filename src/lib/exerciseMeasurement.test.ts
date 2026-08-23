import { describe, expect, it } from 'vitest';
import { DEFAULT_EXERCISES } from '@/types';
import {
  DEFAULT_DURATION_SECONDS,
  createTemplateExerciseDefaults,
  formatCompletedSet,
  formatLoadValue,
  formatTargetLine,
  getExerciseMeasurementType,
  normalizeGeneratedExercise,
  resolvePreferredLoad,
} from '@/lib/exerciseMeasurement';
import {
  exerciseMeasurementMessages,
  type AppLocale,
} from '@/lib/i18n/exerciseMeasurement';

const LOCALES: AppLocale[] = ['fi', 'en', 'sv'];

describe('getExerciseMeasurementType', () => {
  it('classifies known isometric catalog holds as duration', () => {
    expect(getExerciseMeasurementType({ id: 'lankku' })).toBe('duration');
    expect(getExerciseMeasurementType({ id: 'sivulankku' })).toBe('duration');
  });

  it('keeps regular strength movements on weight/kg', () => {
    expect(
      getExerciseMeasurementType({
        id: 'penkkipunnerrus-kasipainoilla',
        name: 'Penkkipunnerrus käsipainoilla',
      })
    ).toBe('weight');
    expect(
      getExerciseMeasurementType({
        id: 'rintapunnerrus',
        name: 'Rintapunnerrus (Push-ups)',
      })
    ).toBe('weight');
  });

  it('detects hold movements from Finnish and English names', () => {
    const durationNames = [
      'Lankku (Plank)',
      'Side plank',
      'Wall sit',
      'Seinäistunta',
      'Dead hang',
      'Hollow hold',
    ];

    for (const name of durationNames) {
      expect(getExerciseMeasurementType({ name })).toBe('duration');
    }
  });

  it('uses an explicit measurement type over name heuristics', () => {
    expect(
      getExerciseMeasurementType({
        id: 'custom-hold',
        name: 'Custom hold',
        measurementType: 'duration',
      })
    ).toBe('duration');
    expect(
      getExerciseMeasurementType({
        id: 'lankku',
        name: 'Lankku (Plank)',
        measurementType: 'weight',
      })
    ).toBe('weight');
  });

  it('marks catalog plank entries as duration', () => {
    const plank = DEFAULT_EXERCISES.find(exercise => exercise.id === 'lankku');
    const sidePlank = DEFAULT_EXERCISES.find(
      exercise => exercise.id === 'sivulankku'
    );

    expect(plank?.measurementType).toBe('duration');
    expect(sidePlank?.measurementType).toBe('duration');
    expect(getExerciseMeasurementType(plank)).toBe('duration');
    expect(getExerciseMeasurementType(sidePlank)).toBe('duration');
  });
});

describe('display formatters', () => {
  it('shows duration targets and set values as seconds, including stored weight-field values', () => {
    expect(formatTargetLine(45, 'duration', 'fi')).toBe('Tavoite: 45 s');
    expect(formatTargetLine(20, 'duration', 'fi')).toBe('Tavoite: 20 s');
    expect(formatCompletedSet(1, 20, 'duration', 'fi')).toBe('20 s');
    expect(formatLoadValue(45, 'duration', 'fi')).toBe('45 s');
  });

  it('keeps weight exercises on kilograms and reps', () => {
    expect(formatTargetLine(20, 'weight', 'fi')).toBe('Tavoitepaino: 20 kg');
    expect(formatCompletedSet(8, 20, 'weight', 'fi')).toBe('8 × 20kg');
    expect(formatLoadValue(20, 'weight', 'fi')).toBe('20 kg');
  });

  it('translates unit labels in Finnish, English, and Swedish', () => {
    const expected = {
      fi: {
        target: 'Tavoite: 45 s',
        weight: 'Tavoitepaino: 20 kg',
        timeLabel: 'Aika',
        weightLabel: 'Paino',
      },
      en: {
        target: 'Target: 45 s',
        weight: 'Target weight: 20 kg',
        timeLabel: 'Time',
        weightLabel: 'Weight',
      },
      sv: {
        target: 'Mål: 45 s',
        weight: 'Målvikt: 20 kg',
        timeLabel: 'Tid',
        weightLabel: 'Vikt',
      },
    } as const;

    for (const locale of LOCALES) {
      expect(formatTargetLine(45, 'duration', locale)).toBe(
        expected[locale].target
      );
      expect(formatTargetLine(20, 'weight', locale)).toBe(
        expected[locale].weight
      );
      expect(exerciseMeasurementMessages[locale].timeLabel).toBe(
        expected[locale].timeLabel
      );
      expect(exerciseMeasurementMessages[locale].weightLabel).toBe(
        expected[locale].weightLabel
      );
    }
  });
});

describe('defaults and AI normalization', () => {
  it('uses 45 seconds for new duration exercises without a stored load', () => {
    expect(resolvePreferredLoad({ id: 'lankku' })).toBe(
      DEFAULT_DURATION_SECONDS
    );
    expect(createTemplateExerciseDefaults('lankku')).toEqual({
      exerciseId: 'lankku',
      targetSets: 3,
      targetReps: 1,
      targetWeight: 45,
    });
  });

  it('reuses a previously stored weight-field value as seconds', () => {
    expect(resolvePreferredLoad({ id: 'lankku' }, [20])).toBe(20);
  });

  it('does not inherit a weight default of 20 kg when no candidate exists', () => {
    expect(resolvePreferredLoad({ id: 'lankku' }, [0, undefined])).toBe(45);
    expect(
      resolvePreferredLoad({ id: 'penkkipunnerrus-kasipainoilla' }, [])
    ).toBe(20);
  });

  it('forces generated plank prescriptions onto 1 rep and seconds', () => {
    expect(
      normalizeGeneratedExercise({
        exerciseId: 'lankku',
        targetSets: 3,
        targetReps: 10,
        targetWeight: 0,
      })
    ).toEqual({
      exerciseId: 'lankku',
      targetSets: 3,
      targetReps: 1,
      targetWeight: 45,
    });

    expect(
      normalizeGeneratedExercise({
        exerciseId: 'lankku',
        targetSets: 3,
        targetReps: 1,
        targetWeight: 20,
      })
    ).toEqual({
      exerciseId: 'lankku',
      targetSets: 3,
      targetReps: 1,
      targetWeight: 20,
    });
  });
});
