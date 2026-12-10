'use client';

import {
  Button,
  Container,
  Heading,
  VStack,
  HStack,
  Text,
  Card,
  IconButton,
  Badge,
} from '@chakra-ui/react';
import { LazyMotion, domAnimation } from 'framer-motion';
import {
  Plus,
  Check,
  Video,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { PAGE_CONTAINER_PROPS } from '@/components/ui/page-heading.utils';
import { RestTimer } from '@/components/workout/RestTimer';
import { WorkoutHeader } from '@/components/workout/WorkoutHeader';
import { ExerciseSetList } from '@/components/workout/ExerciseSetList';
import { WorkoutActiveDialogs } from '@/components/workout/WorkoutActiveDialogs';
import { MuscleGroupBadges } from '@/components/workout/MuscleGroupBadges';
import {
  areAllSetsCompleted,
  formatTime,
  formatWorkoutDuration,
} from '@/components/workout/workoutViewHelpers';
import type { WorkoutActiveScreenProps } from '@/components/workout/workoutActiveScreen.types';
import {
  formatTargetLine,
  getExerciseMeasurementType,
} from '@/lib/exerciseMeasurement';

export function WorkoutActiveScreen({
  currentWorkout,
  rest,
  setEdit,
  theme,
  collapsedExercises,
  progression,
  onAddExercise,
  onFinishWorkout,
  onToggleExerciseCollapse,
  onOpenReplaceExercise,
  onShowExerciseVideo,
  onUpdateSet,
  onCompleteSet,
  onUncompleteSet,
  dialogs,
}: WorkoutActiveScreenProps) {
  const { panelBg, homeBorder, tertiaryTextFg, secondaryTextFg, setMetaFg } =
    theme;

  return (
    <LazyMotion features={domAnimation}>
      <Container {...PAGE_CONTAINER_PROPS}>
        <RestTimer
          isResting={rest.resting}
          restTimer={rest.seconds}
          workoutElapsedTime={rest.elapsed}
          formatTime={formatTime}
          formatWorkoutDuration={formatWorkoutDuration}
          onStopRest={rest.onStop}
          onAdjustRest={rest.onAdjust}
          adjustStepSeconds={rest.stepSeconds}
        />

        <VStack gap={{ base: 8, md: 10 }} align="stretch">
          <WorkoutHeader
            onAddExercise={onAddExercise}
            onFinishWorkout={onFinishWorkout}
          />

          {currentWorkout.exercises.map((workoutExercise, exerciseIndex) => {
            const completed = areAllSetsCompleted(workoutExercise);
            const collapsed = collapsedExercises.has(
              workoutExercise.exerciseId
            );
            const completedSetsCount = workoutExercise.sets.filter(
              set => set.completed
            ).length;
            const totalSetsCount = workoutExercise.sets.length;

            return (
              <Card.Root
                key={workoutExercise.exerciseId}
                bg={panelBg}
                borderWidth="1px"
                borderColor={homeBorder}
                rounded="xl"
                boxShadow="sm"
              >
                <Card.Header pb={collapsed ? 4 : undefined}>
                  <VStack gap={3} align="stretch">
                    <HStack justify="space-between" align="start">
                      <VStack align="start" gap={2} flex="1">
                        <HStack align="center" gap={2} flexWrap="wrap">
                          <Heading size="md">
                            {workoutExercise.exercise.name}
                          </Heading>
                          {completed && (
                            <Badge
                              colorPalette="green"
                              display="flex"
                              alignItems="center"
                              gap={1}
                            >
                              <Check size={12} />
                              Valmis
                            </Badge>
                          )}
                        </HStack>
                        {!collapsed && (
                          <>
                            <Text fontSize="sm" color={tertiaryTextFg} w="full">
                              {formatTargetLine(
                                workoutExercise.targetWeight,
                                getExerciseMeasurementType(
                                  workoutExercise.exercise
                                )
                              )}
                            </Text>
                            <HStack gap={2} wrap="wrap" align="center">
                              <MuscleGroupBadges
                                muscleGroups={
                                  workoutExercise.exercise.muscle_groups
                                }
                                size="sm"
                              />
                              <Badge colorPalette="gray" size="sm">
                                {completedSetsCount}/{totalSetsCount} sarjaa
                              </Badge>
                            </HStack>
                          </>
                        )}
                      </VStack>
                      <HStack gap={1} flexShrink={0}>
                        <IconButton
                          aria-label={
                            collapsed ? 'Laajenna liike' : 'Pienennä liike'
                          }
                          size="sm"
                          variant="ghost"
                          colorPalette={completed ? 'green' : 'gray'}
                          onClick={() =>
                            onToggleExerciseCollapse(workoutExercise.exerciseId)
                          }
                          title={
                            collapsed ? 'Laajenna liike' : 'Pienennä liike'
                          }
                        >
                          {collapsed ? (
                            <ChevronDown size={16} />
                          ) : (
                            <ChevronUp size={16} />
                          )}
                        </IconButton>
                        <IconButton
                          aria-label="Korvaa liike"
                          size="sm"
                          variant="ghost"
                          colorPalette="orange"
                          onClick={() => onOpenReplaceExercise(exerciseIndex)}
                          title="Korvaa liike toisella"
                        >
                          <RefreshCw size={16} />
                        </IconButton>
                        <IconButton
                          aria-label="Katso ohjevideo"
                          size="sm"
                          variant="ghost"
                          colorPalette="blue"
                          onClick={() =>
                            onShowExerciseVideo(workoutExercise.exercise)
                          }
                        >
                          <Video size={16} />
                        </IconButton>
                      </HStack>
                    </HStack>
                  </VStack>
                </Card.Header>
                {!collapsed && (
                  <Card.Body p={{ base: 3, md: 2 }}>
                    <ExerciseSetList
                      progression={progression[workoutExercise.exerciseId]}
                      workoutExercise={workoutExercise}
                      exerciseIndex={exerciseIndex}
                      homeBorder={homeBorder}
                      setMetaFg={setMetaFg}
                      secondaryTextFg={secondaryTextFg}
                      editModePerSet={setEdit.modes}
                      weightDraftBySet={setEdit.drafts}
                      checkEditMode={setEdit.checkEditMode}
                      onUpdateSet={(exIdx, setIdx, updates) => {
                        void onUpdateSet(exIdx, setIdx, updates);
                      }}
                      onCompleteSet={(exIdx, setIdx) => {
                        void onCompleteSet(exIdx, setIdx);
                      }}
                      onUncompleteSet={(exIdx, setIdx) => {
                        void onUncompleteSet(exIdx, setIdx);
                      }}
                      onToggleSetEditMode={setEdit.onToggleMode}
                      onWeightDraftChange={setEdit.onDraftChange}
                    />
                  </Card.Body>
                )}
              </Card.Root>
            );
          })}

          {currentWorkout.exercises.length === 0 && (
            <Card.Root
              textAlign="center"
              p={8}
              bg={panelBg}
              borderWidth="1px"
              borderColor={homeBorder}
              rounded="xl"
              boxShadow="sm"
            >
              <Card.Body>
                <VStack gap={4}>
                  <Text fontSize="lg" color={secondaryTextFg}>
                    Ei liikkeitä valittu
                  </Text>
                  <Text fontSize="sm" color={tertiaryTextFg}>
                    Lisää liikkeitä aloittaaksesi treenin
                  </Text>
                  <Button onClick={onAddExercise} colorPalette="blue">
                    <Plus size={16} />
                    Lisää liike
                  </Button>
                </VStack>
              </Card.Body>
            </Card.Root>
          )}
        </VStack>

        <WorkoutActiveDialogs {...dialogs} />
      </Container>
    </LazyMotion>
  );
}
