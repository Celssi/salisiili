'use client';

import {
  Box,
  Button,
  Card,
  Heading,
  VStack,
  HStack,
  Text,
  Input,
  useDisclosure,
  Badge,
  Flex,
  Spacer,
  Separator,
  useDisclosure as useAlertDisclosure,
} from '@chakra-ui/react';
import {
  NumberInputRoot,
  NumberInputField,
} from '@/components/ui/number-input';
import {
  AccordionRoot,
  AccordionItem,
  AccordionItemTrigger,
  AccordionItemContent,
} from '@/components/ui/accordion';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogCloseTrigger,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { toaster } from '@/components/ui/toaster';
import { notificationService } from '@/lib/notificationService';
import { useState, useRef, useEffect } from 'react';
import { Edit, Plus, Trash2, Save, X, Dumbbell } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { updateWorkoutProgram, deleteWorkoutProgram } from '@/lib/firestore';
import { WorkoutProgram, WorkoutTemplate, DEFAULT_EXERCISES } from '@/types';

interface WorkoutTemplateEditorProps {
  program: WorkoutProgram;
  onProgramUpdated: () => void;
  onProgramDeleted?: () => void;
}

export default function WorkoutTemplateEditor({
  program,
  onProgramUpdated,
  onProgramDeleted,
}: WorkoutTemplateEditorProps) {
  const { user } = useAuth();
  const [editedProgram, setEditedProgram] = useState<WorkoutProgram>(
    JSON.parse(JSON.stringify(program))
  );
  const [, setSelectedTemplateIndex] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteTemplateIndex, setDeleteTemplateIndex] = useState<number | null>(
    null
  );

  // Initialize notification service
  useEffect(() => {
    notificationService.init(toaster);
  }, []);

  const { open, onOpen, onClose } = useDisclosure();
  const {
    open: isAlertOpen,
    onOpen: onAlertOpen,
    onClose: onAlertClose,
  } = useAlertDisclosure();
  const {
    open: isProgramDeleteOpen,
    onOpen: onProgramDeleteOpen,
    onClose: onProgramDeleteClose,
  } = useAlertDisclosure();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const programDeleteCancelRef = useRef<HTMLButtonElement>(null);

  const addNewTemplate = () => {
    const newTemplate: WorkoutTemplate = {
      id: `template_${Date.now()}`,
      name: 'Uusi harjoitus',
      exercises: [],
      restTime: 120,
    };

    setEditedProgram(prev => ({
      ...prev,
      templates: [...prev.templates, newTemplate],
    }));
    setSelectedTemplateIndex(editedProgram.templates.length);
  };

  const deleteTemplate = (index: number) => {
    setDeleteTemplateIndex(index);
    onAlertOpen();
  };

  const confirmDeleteTemplate = () => {
    if (deleteTemplateIndex !== null) {
      setEditedProgram(prev => ({
        ...prev,
        templates: prev.templates.filter((_, i) => i !== deleteTemplateIndex),
      }));
      setDeleteTemplateIndex(null);
    }
    onAlertClose();
  };

  const updateTemplate = (
    index: number,
    field: keyof WorkoutTemplate,
    value: any
  ) => {
    setEditedProgram(prev => ({
      ...prev,
      templates: prev.templates.map((template, i) =>
        i === index ? { ...template, [field]: value } : template
      ),
    }));
  };

  const addExerciseToTemplate = (templateIndex: number) => {
    const newExercise = {
      exerciseId: DEFAULT_EXERCISES[0].id,
      targetSets: 3,
      targetReps: 10,
      targetWeight: 10,
    };

    setEditedProgram(prev => ({
      ...prev,
      templates: prev.templates.map((template, i) =>
        i === templateIndex
          ? { ...template, exercises: [...template.exercises, newExercise] }
          : template
      ),
    }));
  };

  const removeExerciseFromTemplate = (
    templateIndex: number,
    exerciseIndex: number
  ) => {
    setEditedProgram(prev => ({
      ...prev,
      templates: prev.templates.map((template, i) =>
        i === templateIndex
          ? {
              ...template,
              exercises: template.exercises.filter(
                (_, ei) => ei !== exerciseIndex
              ),
            }
          : template
      ),
    }));
  };

  const updateExerciseInTemplate = (
    templateIndex: number,
    exerciseIndex: number,
    field: string,
    value: any
  ) => {
    setEditedProgram(prev => ({
      ...prev,
      templates: prev.templates.map((template, i) =>
        i === templateIndex
          ? {
              ...template,
              exercises: template.exercises.map((exercise, ei) =>
                ei === exerciseIndex
                  ? { ...exercise, [field]: value }
                  : exercise
              ),
            }
          : template
      ),
    }));
  };

  const saveProgram = async () => {
    if (!user) return;

    setIsSaving(true);
    try {
      await updateWorkoutProgram(program.id, {
        name: editedProgram.name,
        description: editedProgram.description,
        weeklyFrequency: editedProgram.weeklyFrequency,
        templates: editedProgram.templates,
      });

      notificationService.programSaved();

      onProgramUpdated();
      onClose();
    } catch (error) {
      console.error('Error saving program:', error);
      notificationService.saveError();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProgram = async () => {
    if (!user?.email) return;

    setIsDeleting(true);
    try {
      await deleteWorkoutProgram(program.id);

      if (onProgramDeleted) {
        onProgramDeleted();
      }

      onProgramDeleteClose();

      notificationService.programDeleted();
    } catch (error) {
      console.error('Error deleting program:', error);
      notificationService.deleteError();
    } finally {
      setIsDeleting(false);
    }
  };

  const resetChanges = () => {
    setEditedProgram(JSON.parse(JSON.stringify(program)));
  };

  const handleCancel = () => {
    resetChanges();
    onClose();
  };

  return (
    <Box mt={8}>
      <VStack gap={3} width="100%">
        <Button colorPalette="blue" onClick={onOpen} size="lg" width="100%">
          <Edit size={20} />
          Muokkaa ohjelmaa
        </Button>

        <Button
          colorPalette="red"
          onClick={onProgramDeleteOpen}
          size="lg"
          width="100%"
        >
          <Trash2 size={20} />
          Poista ohjelma
        </Button>
      </VStack>

      <DialogRoot
        open={open}
        onOpenChange={({ open }) => !open && onClose()}
        size={{ base: 'full', md: 'xl' }}
      >
        <DialogContent
          maxH="90vh"
          mt={{ base: '2', md: '8' }}
          maxW={{ base: '100vw', md: '4xl' }}
          w={{ base: '100vw', md: '4xl' }}
        >
          <DialogHeader>
            <DialogTitle>
              <HStack>
                <Edit size={24} />
                <Text>Muokkaa harjoitusohjelmaa</Text>
              </HStack>
            </DialogTitle>
            <DialogCloseTrigger />
          </DialogHeader>
          <DialogBody overflowY="auto">
            <VStack gap={6} align="stretch">
              {/* Program Basic Info */}
              <Card.Root>
                <Card.Header>
                  <Heading size="sm">Ohjelman perustiedot</Heading>
                </Card.Header>
                <Card.Body>
                  <VStack gap={4}>
                    <Field label="Ohjelman nimi">
                      <Input
                        value={editedProgram.name}
                        onChange={e =>
                          setEditedProgram(prev => ({
                            ...prev,
                            name: e.target.value,
                          }))
                        }
                      />
                    </Field>

                    <Field label="Kuvaus">
                      <Input
                        value={editedProgram.description || ''}
                        onChange={e =>
                          setEditedProgram(prev => ({
                            ...prev,
                            description: e.target.value,
                          }))
                        }
                        placeholder="Lyhyt kuvaus ohjelmasta..."
                      />
                    </Field>

                    <Field label="Viikkotaajuus">
                      <NumberInputRoot
                        min={1}
                        max={7}
                        value={editedProgram.weeklyFrequency?.toString() || ''}
                        onValueChange={({ value }) =>
                          setEditedProgram(prev => ({
                            ...prev,
                            weeklyFrequency: parseInt(value) || 1,
                          }))
                        }
                      >
                        <NumberInputField />
                      </NumberInputRoot>
                    </Field>
                  </VStack>
                </Card.Body>
              </Card.Root>

              {/* Templates */}
              <Card.Root>
                <Card.Header>
                  <HStack>
                    <Heading size="sm">
                      Harjoitusmallit ({editedProgram.templates.length})
                    </Heading>
                    <Spacer />
                    <Button
                      size="sm"
                      colorPalette="green"
                      onClick={addNewTemplate}
                    >
                      <Plus size={16} />
                      Lisää malli
                    </Button>
                  </HStack>
                </Card.Header>
                <Card.Body>
                  <AccordionRoot multiple>
                    {editedProgram.templates.map((template, templateIndex) => (
                      <AccordionItem
                        key={templateIndex}
                        value={templateIndex.toString()}
                      >
                        <HStack gap={0}>
                          <AccordionItemTrigger flex="1">
                            <Box flex="1" textAlign="left">
                              <HStack>
                                <Dumbbell size={16} />
                                <Text fontWeight="medium">{template.name}</Text>
                                <Badge colorPalette="blue">
                                  {template.exercises.length} liikettä
                                </Badge>
                              </HStack>
                            </Box>
                          </AccordionItemTrigger>
                        </HStack>
                        <AccordionItemContent pb={4}>
                          <VStack gap={4} align="stretch">
                            {/* Template Basic Info - Responsive Layout */}
                            <VStack gap={4} align="stretch">
                              <Field label="Mallin nimi">
                                <Input
                                  value={template.name}
                                  onChange={e =>
                                    updateTemplate(
                                      templateIndex,
                                      'name',
                                      e.target.value
                                    )
                                  }
                                />
                              </Field>

                              <Field label="Lepoaika (s)">
                                <NumberInputRoot
                                  min={30}
                                  max={600}
                                  step={30}
                                  value={(template.restTime || 120).toString()}
                                  onValueChange={({ value }) =>
                                    updateTemplate(
                                      templateIndex,
                                      'restTime',
                                      parseInt(value) || 120
                                    )
                                  }
                                >
                                  <NumberInputField />
                                </NumberInputRoot>
                              </Field>
                              <Button
                                size="sm"
                                colorPalette="red"
                                onClick={() => deleteTemplate(templateIndex)}
                              >
                                <Trash2 size={16} />
                                Poista malli
                              </Button>
                            </VStack>

                            <Separator />

                            {/* Exercises */}
                            <Box>
                              <HStack mb={3}>
                                <Heading size="xs">Liikkeet</Heading>
                                <Spacer />
                                <Button
                                  size="sm"
                                  colorPalette="blue"
                                  onClick={() =>
                                    addExerciseToTemplate(templateIndex)
                                  }
                                >
                                  <Plus size={14} />
                                  Lisää liike
                                </Button>
                              </HStack>

                              <VStack gap={3} w="full">
                                {template.exercises.map(
                                  (exercise, exerciseIndex) => (
                                    <Card.Root
                                      key={exerciseIndex}
                                      width="100%"
                                      size="sm"
                                    >
                                      <Card.Body w="full">
                                        <VStack gap={3} w="full">
                                          <VStack
                                            gap={3}
                                            align="stretch"
                                            w="full"
                                          >
                                            {/* Exercise Selection - Full width on all devices */}
                                            <Field label="Liike">
                                              <select
                                                value={exercise.exerciseId}
                                                onChange={e =>
                                                  updateExerciseInTemplate(
                                                    templateIndex,
                                                    exerciseIndex,
                                                    'exerciseId',
                                                    e.target.value
                                                  )
                                                }
                                                style={{
                                                  padding: '8px 12px',
                                                  paddingRight: '48px',
                                                  border: '1px solid #e2e8f0',
                                                  borderRadius: '6px',
                                                  width: '100%',
                                                  fontSize: '14px',
                                                  backgroundColor: 'white',
                                                  appearance: 'none',
                                                  backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e")`,
                                                  backgroundPosition:
                                                    'right 12px center',
                                                  backgroundRepeat: 'no-repeat',
                                                  backgroundSize: '16px',
                                                }}
                                              >
                                                {DEFAULT_EXERCISES.sort(
                                                  (a, b) =>
                                                    a.name.localeCompare(b.name)
                                                ).map(ex => (
                                                  <option
                                                    key={ex.id}
                                                    value={ex.id}
                                                  >
                                                    {ex.name}
                                                  </option>
                                                ))}
                                              </select>
                                            </Field>

                                            {/* Exercise Parameters - Column layout for better desktop experience */}
                                            <Box>
                                              {/* Column Headers - Desktop only */}
                                              <Flex
                                                display={{
                                                  base: 'none',
                                                  md: 'flex',
                                                }}
                                                gap={3}
                                                mb={2}
                                                px={2}
                                                fontSize="sm"
                                                fontWeight="semibold"
                                                color="gray.600"
                                              >
                                                <Box
                                                  flex="1"
                                                  textAlign="center"
                                                >
                                                  Sarjat
                                                </Box>
                                                <Box
                                                  flex="1"
                                                  textAlign="center"
                                                >
                                                  Toistot
                                                </Box>
                                                <Box
                                                  flex="1"
                                                  textAlign="center"
                                                >
                                                  Paino (kg)
                                                </Box>
                                                <Box w="100px"></Box>
                                              </Flex>

                                              {/* Values Row */}
                                              <Flex
                                                direction={{
                                                  base: 'column',
                                                  md: 'row',
                                                }}
                                                gap={3}
                                                align={{
                                                  base: 'stretch',
                                                  md: 'center',
                                                }}
                                              >
                                                {/* Mobile: Show labels, Desktop: Hide labels */}
                                                <Box flex="1">
                                                  <Field
                                                    label="Sarjat"
                                                    display={{
                                                      base: 'block',
                                                      md: 'none',
                                                    }}
                                                  >
                                                    <NumberInputRoot
                                                      min={1}
                                                      max={10}
                                                      value={
                                                        exercise.targetSets?.toString() ||
                                                        ''
                                                      }
                                                      onValueChange={({
                                                        value,
                                                      }) =>
                                                        updateExerciseInTemplate(
                                                          templateIndex,
                                                          exerciseIndex,
                                                          'targetSets',
                                                          parseInt(value) || 1
                                                        )
                                                      }
                                                      size="sm"
                                                    >
                                                      <NumberInputField textAlign="center" />
                                                    </NumberInputRoot>
                                                  </Field>
                                                  <Box
                                                    display={{
                                                      base: 'none',
                                                      md: 'block',
                                                    }}
                                                  >
                                                    <NumberInputRoot
                                                      min={1}
                                                      max={10}
                                                      value={
                                                        exercise.targetSets?.toString() ||
                                                        ''
                                                      }
                                                      onValueChange={({
                                                        value,
                                                      }) =>
                                                        updateExerciseInTemplate(
                                                          templateIndex,
                                                          exerciseIndex,
                                                          'targetSets',
                                                          parseInt(value) || 1
                                                        )
                                                      }
                                                      size="sm"
                                                    >
                                                      <NumberInputField textAlign="center" />
                                                    </NumberInputRoot>
                                                  </Box>
                                                </Box>

                                                <Box flex="1">
                                                  <Field
                                                    label="Toistot"
                                                    display={{
                                                      base: 'block',
                                                      md: 'none',
                                                    }}
                                                  >
                                                    <NumberInputRoot
                                                      min={1}
                                                      max={50}
                                                      value={
                                                        exercise.targetReps?.toString() ||
                                                        ''
                                                      }
                                                      onValueChange={({
                                                        value,
                                                      }) =>
                                                        updateExerciseInTemplate(
                                                          templateIndex,
                                                          exerciseIndex,
                                                          'targetReps',
                                                          parseInt(value) || 1
                                                        )
                                                      }
                                                      size="sm"
                                                    >
                                                      <NumberInputField textAlign="center" />
                                                    </NumberInputRoot>
                                                  </Field>
                                                  <Box
                                                    display={{
                                                      base: 'none',
                                                      md: 'block',
                                                    }}
                                                  >
                                                    <NumberInputRoot
                                                      min={1}
                                                      max={50}
                                                      value={
                                                        exercise.targetReps?.toString() ||
                                                        ''
                                                      }
                                                      onValueChange={({
                                                        value,
                                                      }) =>
                                                        updateExerciseInTemplate(
                                                          templateIndex,
                                                          exerciseIndex,
                                                          'targetReps',
                                                          parseInt(value) || 1
                                                        )
                                                      }
                                                      size="sm"
                                                    >
                                                      <NumberInputField textAlign="center" />
                                                    </NumberInputRoot>
                                                  </Box>
                                                </Box>

                                                <Box flex="1">
                                                  <Field
                                                    label="Paino (kg)"
                                                    display={{
                                                      base: 'block',
                                                      md: 'none',
                                                    }}
                                                  >
                                                    <NumberInputRoot
                                                      min={0}
                                                      max={500}
                                                      step={2.5}
                                                      value={(
                                                        exercise.targetWeight ||
                                                        0
                                                      ).toString()}
                                                      onValueChange={({
                                                        value,
                                                      }) =>
                                                        updateExerciseInTemplate(
                                                          templateIndex,
                                                          exerciseIndex,
                                                          'targetWeight',
                                                          parseFloat(value) || 0
                                                        )
                                                      }
                                                      size="sm"
                                                    >
                                                      <NumberInputField textAlign="center" />
                                                    </NumberInputRoot>
                                                  </Field>
                                                  <Box
                                                    display={{
                                                      base: 'none',
                                                      md: 'block',
                                                    }}
                                                  >
                                                    <NumberInputRoot
                                                      min={0}
                                                      max={500}
                                                      step={2.5}
                                                      value={(
                                                        exercise.targetWeight ||
                                                        0
                                                      ).toString()}
                                                      onValueChange={({
                                                        value,
                                                      }) =>
                                                        updateExerciseInTemplate(
                                                          templateIndex,
                                                          exerciseIndex,
                                                          'targetWeight',
                                                          parseFloat(value) || 0
                                                        )
                                                      }
                                                      size="sm"
                                                    >
                                                      <NumberInputField textAlign="center" />
                                                    </NumberInputRoot>
                                                  </Box>
                                                </Box>

                                                <Button
                                                  size="sm"
                                                  colorPalette="red"
                                                  onClick={() =>
                                                    removeExerciseFromTemplate(
                                                      templateIndex,
                                                      exerciseIndex
                                                    )
                                                  }
                                                  w={{
                                                    base: '100%',
                                                    md: '100px',
                                                  }}
                                                  flexShrink={0}
                                                >
                                                  <Trash2 size={16} />
                                                  <Text
                                                    display={{
                                                      base: 'inline',
                                                      md: 'none',
                                                    }}
                                                    ml={2}
                                                  >
                                                    Poista liike
                                                  </Text>
                                                </Button>
                                              </Flex>
                                            </Box>
                                          </VStack>
                                        </VStack>
                                      </Card.Body>
                                    </Card.Root>
                                  )
                                )}

                                {template.exercises.length === 0 && (
                                  <Text
                                    color="gray.500"
                                    fontSize="sm"
                                    textAlign="center"
                                    py={4}
                                  >
                                    Ei liikkeitä. Lisää liike ylläolevasta
                                    napista.
                                  </Text>
                                )}
                              </VStack>
                            </Box>
                          </VStack>
                        </AccordionItemContent>
                      </AccordionItem>
                    ))}
                  </AccordionRoot>

                  {editedProgram.templates.length === 0 && (
                    <Text color="gray.500" textAlign="center" py={8}>
                      Ei malleja. Lisää ensimmäinen malli ylläolevasta napista.
                    </Text>
                  )}
                </Card.Body>
              </Card.Root>
            </VStack>
          </DialogBody>
          <DialogFooter>
            <HStack gap={3}>
              <Button variant="ghost" onClick={handleCancel}>
                <X size={16} style={{ marginRight: '8px' }} />
                Peruuta
              </Button>
              <Button
                colorPalette="blue"
                onClick={saveProgram}
                loading={isSaving}
                loadingText="Tallennetaan..."
              >
                <Save size={16} style={{ marginRight: '8px' }} />
                Tallenna
              </Button>
            </HStack>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>

      <DialogRoot
        open={isAlertOpen}
        onOpenChange={({ open }) => !open && onAlertClose()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle fontSize="lg" fontWeight="bold">
              Poista harjoitusmalli
            </DialogTitle>
            <DialogCloseTrigger />
          </DialogHeader>

          <DialogBody>
            Oletko varma että haluat poistaa tämän harjoitusmallin? Toimintoa ei
            voi peruuttaa.
          </DialogBody>

          <DialogFooter>
            <Button ref={cancelRef} variant="ghost" onClick={onAlertClose}>
              Peruuta
            </Button>
            <Button colorPalette="red" onClick={confirmDeleteTemplate} ml={3}>
              Poista
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>

      <DialogRoot
        open={isProgramDeleteOpen}
        onOpenChange={({ open }) => !open && onProgramDeleteClose()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle fontSize="lg" fontWeight="bold">
              Poista harjoitusohjelma
            </DialogTitle>
            <DialogCloseTrigger />
          </DialogHeader>

          <DialogBody>
            Oletko varma että haluat poistaa harjoitusohjelman "{program.name}
            "? Kaikki ohjelman harjoitusmallit poistetaan pysyvästi. Toimintoa
            ei voi peruuttaa.
          </DialogBody>

          <DialogFooter>
            <Button
              ref={programDeleteCancelRef}
              variant="ghost"
              onClick={onProgramDeleteClose}
            >
              Peruuta
            </Button>
            <Button
              colorPalette="red"
              onClick={handleDeleteProgram}
              ml={3}
              loading={isDeleting}
              loadingText="Poistetaan..."
            >
              Poista ohjelma
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </Box>
  );
}
