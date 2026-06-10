'use client';

import {
  Box,
  Button,
  VStack,
  useDisclosure,
  useDisclosure as useAlertDisclosure,
} from '@chakra-ui/react';
import { DestructiveConfirmDialog } from '@/components/ui/destructive-confirm-dialog';
import { toaster } from '@/components/ui/toaster';
import { notificationService } from '@/lib/notificationService';
import { useRef, useEffect, useReducer } from 'react';
import { Edit, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { updateWorkoutProgram, deleteWorkoutProgram } from '@/lib/firestore';
import { WorkoutProgram } from '@/types';
import { programReducer } from '@/components/workout-template-editor/programReducer';
import { WorkoutProgramEditDialog } from '@/components/workout-template-editor/WorkoutProgramEditDialog';

interface WorkoutTemplateEditorProps {
  program: WorkoutProgram;
  onProgramUpdated: () => void;
  onProgramDeleted?: () => void;
}

interface EditorUiState {
  isSaving: boolean;
  isDeleting: boolean;
  deleteTemplateIndex: number | null;
}

type EditorUiAction =
  | { type: 'SAVE_START' }
  | { type: 'SAVE_END' }
  | { type: 'DELETE_START' }
  | { type: 'DELETE_END' }
  | { type: 'SET_DELETE_TEMPLATE_INDEX'; index: number | null };

const initialUiState: EditorUiState = {
  isSaving: false,
  isDeleting: false,
  deleteTemplateIndex: null,
};

function editorUiReducer(
  state: EditorUiState,
  action: EditorUiAction
): EditorUiState {
  switch (action.type) {
    case 'SAVE_START':
      return { ...state, isSaving: true };
    case 'SAVE_END':
      return { ...state, isSaving: false };
    case 'DELETE_START':
      return { ...state, isDeleting: true };
    case 'DELETE_END':
      return { ...state, isDeleting: false };
    case 'SET_DELETE_TEMPLATE_INDEX':
      return { ...state, deleteTemplateIndex: action.index };
    default:
      return state;
  }
}

export default function WorkoutTemplateEditor({
  program,
  onProgramUpdated,
  onProgramDeleted,
}: WorkoutTemplateEditorProps) {
  const { user } = useAuth();
  const [editedProgram, dispatchProgram] = useReducer(
    programReducer,
    program,
    p => JSON.parse(JSON.stringify(p))
  );
  const [uiState, dispatchUi] = useReducer(editorUiReducer, initialUiState);
  const { isSaving, isDeleting, deleteTemplateIndex } = uiState;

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

  const deleteTemplate = (index: number) => {
    dispatchUi({ type: 'SET_DELETE_TEMPLATE_INDEX', index });
    onAlertOpen();
  };

  const confirmDeleteTemplate = () => {
    if (deleteTemplateIndex !== null) {
      dispatchProgram({ type: 'DELETE_TEMPLATE', index: deleteTemplateIndex });
      dispatchUi({ type: 'SET_DELETE_TEMPLATE_INDEX', index: null });
    }
    onAlertClose();
  };

  const saveProgram = async () => {
    if (!user) return;

    dispatchUi({ type: 'SAVE_START' });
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
      dispatchUi({ type: 'SAVE_END' });
    }
  };

  const handleDeleteProgram = async () => {
    if (!user?.email) return;

    dispatchUi({ type: 'DELETE_START' });
    try {
      await deleteWorkoutProgram(program.id);
      onProgramDeleted?.();
      onProgramDeleteClose();
      notificationService.programDeleted();
    } catch (error) {
      console.error('Error deleting program:', error);
      notificationService.deleteError();
    } finally {
      dispatchUi({ type: 'DELETE_END' });
    }
  };

  const handleCancel = () => {
    dispatchProgram({ type: 'RESET', program });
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

      <WorkoutProgramEditDialog
        open={open}
        onClose={onClose}
        editedProgram={editedProgram}
        dispatchProgram={dispatchProgram}
        isSaving={isSaving}
        onSave={saveProgram}
        onCancel={handleCancel}
        onDeleteTemplate={deleteTemplate}
      />

      <DestructiveConfirmDialog
        open={isAlertOpen}
        onOpenChange={({ open: isOpen }) => !isOpen && onAlertClose()}
        title="Poista harjoitusmalli"
        cancelRef={cancelRef}
        onCancel={onAlertClose}
        onConfirm={confirmDeleteTemplate}
      >
        Oletko varma että haluat poistaa tämän harjoitusmallin? Toimintoa ei voi
        peruuttaa.
      </DestructiveConfirmDialog>

      <DestructiveConfirmDialog
        open={isProgramDeleteOpen}
        onOpenChange={({ open: isOpen }) => !isOpen && onProgramDeleteClose()}
        title="Poista harjoitusohjelma"
        cancelRef={programDeleteCancelRef}
        onCancel={onProgramDeleteClose}
        onConfirm={handleDeleteProgram}
        confirmLabel="Poista ohjelma"
        confirmLoading={isDeleting}
        confirmLoadingText="Poistetaan..."
      >
        {`Oletko varma että haluat poistaa harjoitusohjelman "${program.name}"? Kaikki ohjelman harjoitusmallit poistetaan pysyvästi. Toimintoa ei voi peruuttaa.`}
      </DestructiveConfirmDialog>
    </Box>
  );
}
