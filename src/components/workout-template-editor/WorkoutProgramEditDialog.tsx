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
  Badge,
  Spacer,
  Separator,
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
import { useColorModeValue } from '@/components/ui/color-mode';
import { Edit, Plus, Trash2, Save, X, Dumbbell } from 'lucide-react';
import { WorkoutProgram } from '@/types';
import { TemplateExercisesList } from '@/components/workout-template-editor/TemplateExerciseEditor';
import { ProgramAction } from '@/components/workout-template-editor/programReducer';
import { Dispatch } from 'react';
import { exercisesLabel } from '@/lib/finnishPlural';

interface WorkoutProgramEditDialogProps {
  open: boolean;
  onClose: () => void;
  editedProgram: WorkoutProgram;
  dispatchProgram: Dispatch<ProgramAction>;
  isSaving: boolean;
  onSave: () => void;
  onCancel: () => void;
  onDeleteTemplate: (index: number) => void;
}

export function WorkoutProgramEditDialog({
  open,
  onClose,
  editedProgram,
  dispatchProgram,
  isSaving,
  onSave,
  onCancel,
  onDeleteTemplate,
}: WorkoutProgramEditDialogProps) {
  const emptyStateFg = useColorModeValue('gray.600', 'gray.300');

  return (
    <DialogRoot
      open={open}
      onOpenChange={({ open: isOpen }) => !isOpen && onClose()}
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
            <Card.Root>
              <Card.Header>
                <Heading as="h3" size="sm">
                  Ohjelman perustiedot
                </Heading>
              </Card.Header>
              <Card.Body>
                <VStack gap={4}>
                  <Field label="Ohjelman nimi">
                    <Input
                      value={editedProgram.name}
                      onChange={e =>
                        dispatchProgram({
                          type: 'SET_FIELD',
                          field: 'name',
                          value: e.target.value,
                        })
                      }
                    />
                  </Field>

                  <Field label="Kuvaus">
                    <Input
                      value={editedProgram.description || ''}
                      onChange={e =>
                        dispatchProgram({
                          type: 'SET_FIELD',
                          field: 'description',
                          value: e.target.value,
                        })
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
                        dispatchProgram({
                          type: 'SET_FIELD',
                          field: 'weeklyFrequency',
                          value: parseInt(value) || 1,
                        })
                      }
                    >
                      <NumberInputField />
                    </NumberInputRoot>
                  </Field>
                </VStack>
              </Card.Body>
            </Card.Root>

            <Card.Root>
              <Card.Header>
                <HStack>
                  <Heading as="h3" size="sm">
                    Harjoitusmallit ({editedProgram.templates.length})
                  </Heading>
                  <Spacer />
                  <Button
                    size="sm"
                    colorPalette="green"
                    onClick={() => dispatchProgram({ type: 'ADD_TEMPLATE' })}
                  >
                    <Plus size={16} />
                    Lisää malli
                  </Button>
                </HStack>
              </Card.Header>
              <Card.Body>
                <AccordionRoot multiple>
                  {editedProgram.templates.map((template, templateIndex) => (
                    <AccordionItem key={template.id} value={template.id}>
                      <AccordionItemTrigger flex="1">
                        <Box flex="1" textAlign="left">
                          <HStack>
                            <Dumbbell size={16} />
                            <Text fontWeight="medium">{template.name}</Text>
                            <Badge colorPalette="blue">
                              {exercisesLabel(template.exercises.length)}
                            </Badge>
                          </HStack>
                        </Box>
                      </AccordionItemTrigger>
                      <AccordionItemContent pb={4}>
                        <VStack gap={4} align="stretch">
                          <Field label="Mallin nimi">
                            <Input
                              value={template.name}
                              onChange={e =>
                                dispatchProgram({
                                  type: 'UPDATE_TEMPLATE',
                                  index: templateIndex,
                                  field: 'name',
                                  value: e.target.value,
                                })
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
                                dispatchProgram({
                                  type: 'UPDATE_TEMPLATE',
                                  index: templateIndex,
                                  field: 'restTime',
                                  value: parseInt(value) || 120,
                                })
                              }
                            >
                              <NumberInputField />
                            </NumberInputRoot>
                          </Field>

                          <Button
                            size="sm"
                            colorPalette="red"
                            onClick={() => onDeleteTemplate(templateIndex)}
                          >
                            <Trash2 size={16} />
                            Poista malli
                          </Button>

                          <Separator />

                          <TemplateExercisesList
                            templateId={template.id}
                            exercises={template.exercises}
                            onAddExercise={() =>
                              dispatchProgram({
                                type: 'ADD_EXERCISE',
                                templateIndex,
                              })
                            }
                            onUpdateExercise={(exerciseIndex, field, value) =>
                              dispatchProgram({
                                type: 'UPDATE_EXERCISE',
                                templateIndex,
                                exerciseIndex,
                                field,
                                value,
                              })
                            }
                            onRemoveExercise={exerciseIndex =>
                              dispatchProgram({
                                type: 'REMOVE_EXERCISE',
                                templateIndex,
                                exerciseIndex,
                              })
                            }
                          />
                        </VStack>
                      </AccordionItemContent>
                    </AccordionItem>
                  ))}
                </AccordionRoot>

                {editedProgram.templates.length === 0 && (
                  <Text color={emptyStateFg} textAlign="center" py={8}>
                    Ei malleja. Lisää ensimmäinen malli ylläolevasta napista.
                  </Text>
                )}
              </Card.Body>
            </Card.Root>
          </VStack>
        </DialogBody>
        <DialogFooter>
          <HStack gap={3}>
            <Button variant="ghost" onClick={onCancel}>
              <X size={16} style={{ marginRight: '8px' }} />
              Peruuta
            </Button>
            <Button
              colorPalette="blue"
              onClick={onSave}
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
  );
}
