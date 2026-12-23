'use client';

import { Button, Card, Heading, HStack, Text, VStack } from '@chakra-ui/react';
import { useState } from 'react';
import { toaster } from '@/components/ui/toaster-store';
import { DestructiveConfirmDialog } from '@/components/ui/destructive-confirm-dialog';
import { deleteAllUserData, exportWorkoutHistory } from '@/lib/accountData';

export function ProfileDataCards({
  email,
  helperTextFg,
  onDeleted,
}: {
  email: string | undefined;
  helperTextFg: string;
  onDeleted: () => Promise<void>;
}) {
  const [exporting, setExporting] = useState<'csv' | 'json' | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleExport = async (format: 'csv' | 'json') => {
    if (!email) return;
    setExporting(format);
    try {
      const count = await exportWorkoutHistory(email, format);
      toaster.success({
        title: 'Viety',
        description:
          count === 1
            ? `1 treeni vietiin ${format.toUpperCase()}-tiedostoon.`
            : `${count} treeniä vietiin ${format.toUpperCase()}-tiedostoon.`,
      });
    } catch (error) {
      toaster.error({
        title: 'Virhe',
        description:
          error instanceof Error
            ? error.message
            : 'Treenihistorian vienti epäonnistui.',
      });
    } finally {
      setExporting(null);
    }
  };

  const handleDeleteAccount = async () => {
    if (!email) return;
    setDeleting(true);
    try {
      await deleteAllUserData(email);
      toaster.success({
        title: 'Tiedot poistettu',
        description: 'Treenit, ohjelmat ja tilastot poistettiin.',
      });
      setDeleteOpen(false);
      await onDeleted();
    } catch (error) {
      console.error('Account data delete failed:', error);
      toaster.error({
        title: 'Virhe',
        description: 'Tietojen poistaminen epäonnistui. Yritä uudelleen.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Card.Root>
        <Card.Header>
          <Heading size="md">Vie treenihistoria</Heading>
        </Card.Header>
        <Card.Body>
          <VStack align="stretch" gap={4}>
            <Text fontSize="sm" color={helperTextFg}>
              Lataa treenit CSV- tai JSON-tiedostona. CSV sopii
              taulukkolaskentaan, JSON säilyttää treenin rakenteen.
            </Text>
            <HStack gap={3} flexWrap="wrap">
              <Button
                colorPalette="blue"
                variant="outline"
                onClick={() => void handleExport('csv')}
                loading={exporting === 'csv'}
                loadingText="Viedään..."
              >
                Vie CSV
              </Button>
              <Button
                colorPalette="blue"
                variant="outline"
                onClick={() => void handleExport('json')}
                loading={exporting === 'json'}
                loadingText="Viedään..."
              >
                Vie JSON
              </Button>
            </HStack>
          </VStack>
        </Card.Body>
      </Card.Root>

      <Card.Root>
        <Card.Header>
          <Heading size="md">Poista omat tiedot</Heading>
        </Card.Header>
        <Card.Body>
          <VStack align="stretch" gap={4}>
            <Text fontSize="sm" color={helperTextFg}>
              Poisto hävittää treenisi, ohjelmasi, tilastosi ja
              profiiliasetuksesi. Vie historia ensin, jos haluat säilyttää
              kopion.
            </Text>
            <Button
              colorPalette="red"
              variant="outline"
              onClick={() => setDeleteOpen(true)}
              alignSelf="start"
            >
              Poista tili ja tiedot
            </Button>
          </VStack>
        </Card.Body>
      </Card.Root>

      <DestructiveConfirmDialog
        open={deleteOpen}
        onOpenChange={details => setDeleteOpen(details.open)}
        title="Poista omat tiedot?"
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => void handleDeleteAccount()}
        confirmLabel="Poista tiedot"
        confirmLoading={deleting}
        confirmLoadingText="Poistetaan..."
      >
        Treenit, ohjelmat, tilastot ja profiili poistetaan pysyvästi. Toimintoa
        ei voi perua.
      </DestructiveConfirmDialog>
    </>
  );
}
