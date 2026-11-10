import { exercisesLabel } from './finnishPlural';
import { CreateToasterReturn } from '@chakra-ui/react';

// Notification types
type NotificationType = 'success' | 'error' | 'warning' | 'info';

interface NotificationOptions {
  title: string;
  description?: string;
  duration?: number;
  isClosable?: boolean;
}

// Different durations for different types
const TYPE_DURATIONS: Record<NotificationType, number> = {
  success: 3000,
  error: 5000,
  warning: 3000,
  info: 3000,
};

class NotificationService {
  private toaster: CreateToasterReturn | null = null;

  // Initialize the service with the toaster
  init(toaster: CreateToasterReturn) {
    this.toaster = toaster;
  }

  private show(type: NotificationType, options: NotificationOptions) {
    if (!this.toaster) {
      console.error('NotificationService not initialized. Call init() first.');
      return;
    }

    const duration = options.duration ?? TYPE_DURATIONS[type];

    this.toaster.create({
      title: options.title,
      description: options.description,
      type: type,
      duration: duration,
    });
  }

  success(options: NotificationOptions) {
    this.show('success', options);
  }

  error(options: NotificationOptions) {
    this.show('error', options);
  }

  warning(options: NotificationOptions) {
    this.show('warning', options);
  }

  info(options: NotificationOptions) {
    this.show('info', options);
  }

  // Convenience methods for common notifications
  workoutStarted(templateName?: string) {
    this.success({
      title: 'Treeni aloitettu',
      description: templateName
        ? `${templateName} -treeni aloitettu ohjelmasta!`
        : 'Hyvää treeniä! Lisää liikkeitä aloittaaksesi.',
    });
  }

  workoutFinished(hasProgram: boolean = false) {
    this.success({
      title: 'Treeni valmis!',
      description: hasProgram
        ? 'Hyvää työtä! Treeni tallennettu ja mallit päivitetty.'
        : 'Hyvää työtä! Treeni tallennettu.',
      duration: 5000,
    });
  }

  workoutContinued() {
    this.success({
      title: 'Treeni jatkettu',
      description: 'Jatkat keskeneräistä treeniä.',
    });
  }

  workoutDiscarded() {
    this.info({
      title: 'Treeni hylätty',
      description: 'Keskeneräinen treeni on poistettu.',
    });
  }

  workoutAlreadyActive() {
    this.warning({
      title: 'Treeni jo käynnissä',
      description: 'Päätä nykyinen treeni ennen uuden aloittamista.',
    });
  }

  setCompleted(summary: string) {
    this.success({
      title: 'Sarja suoritettu!',
      description: `${summary} - Hyvää työtä!`,
      duration: 2000,
    });
  }

  setUncompleted() {
    this.info({
      title: 'Sarja peruttu',
      description: 'Sarjan merkintä poistettu korjausta varten.',
      duration: 2000,
    });
  }

  exercisesAdded(count: number) {
    this.success({
      title: 'Liikkeet lisätty',
      description: `${exercisesLabel(count)} lisätty treeniin.`,
    });
  }

  exerciseReplaced(
    oldName: string,
    newName: string,
    inProgram: boolean = false,
    failed: boolean = false
  ) {
    if (failed) {
      this.warning({
        title: 'Liike korvattu',
        description: `${oldName} korvattiin liikkeellä ${newName}. Ohjelman päivitys epäonnistui.`,
        duration: 4000,
      });
    } else if (inProgram) {
      this.success({
        title: 'Liike korvattu',
        description: `${oldName} korvattiin liikkeellä ${newName} myös ohjelmassa!`,
        duration: 4000,
      });
    } else {
      this.success({
        title: 'Liike korvattu',
        description: `${oldName} korvattiin liikkeellä ${newName} vain tälle kerralle`,
      });
    }
  }

  programActivated(programName: string) {
    this.success({
      title: 'Ohjelma aktivoitu',
      description: `${programName} on nyt aktiivinen ohjelma.`,
    });
  }

  programSaved() {
    this.success({
      title: 'Tallennettu!',
      description: 'Harjoitusohjelma päivitetty onnistuneesti',
    });
  }

  programDeleted() {
    this.success({
      title: 'Ohjelma poistettu',
      description: 'Harjoitusohjelma on poistettu onnistuneesti',
    });
  }

  workoutDeleted() {
    this.success({
      title: 'Treeni poistettu',
      description: 'Treeni on poistettu onnistuneesti.',
    });
  }

  profileUpdated() {
    this.success({
      title: 'Profiili päivitetty',
      description: 'Asetuksesi on tallennettu onnistuneesti.',
    });
  }

  loginSuccess() {
    this.success({
      title: 'Onnistui',
      description: 'Kirjautuminen onnistui.',
    });
  }

  aiProgramCreated() {
    this.success({
      title: 'Onnistui!',
      description: 'AI-pohjainen harjoitusohjelma luotu onnistuneesti',
      duration: 5000,
    });
  }

  checkInComplete() {
    this.success({
      title: 'Check-in valmis!',
      description: 'AI on analysoinut vastauksesi ja luonut suositukset',
      duration: 5000,
    });
  }

  checkInApplied() {
    this.success({
      title: 'Kiitos!',
      description: 'Ohjelmasi on päivitetty suositusten mukaan',
    });
  }

  // Generic error methods
  loadingError() {
    this.error({
      title: 'Virhe',
      description: 'Käyttäjätietojen lataaminen epäonnistui.',
    });
  }

  startWorkoutError() {
    this.error({
      title: 'Virhe',
      description: 'Treenin aloittaminen epäonnistui.',
    });
  }

  finishWorkoutError() {
    this.error({
      title: 'Virhe',
      description: 'Treenin päättäminen epäonnistui.',
    });
  }

  addExercisesError() {
    this.error({
      title: 'Virhe',
      description: 'Liikkeiden lisääminen epäonnistui.',
    });
  }

  discardWorkoutError() {
    this.error({
      title: 'Virhe',
      description: 'Treenin hylkääminen epäonnistui.',
    });
  }

  replaceExerciseError() {
    this.error({
      title: 'Virhe',
      description: 'Liikkeen korvaaminen epäonnistui.',
    });
  }

  exerciseSuggestionsError() {
    this.error({
      title: 'Virhe',
      description: 'Liikevaihtoehtojen hakeminen epäonnistui.',
    });
  }

  saveError() {
    this.error({
      title: 'Virhe',
      description: 'Tallentaminen epäonnistui',
    });
  }

  deleteError() {
    this.error({
      title: 'Virhe',
      description: 'Poistaminen epäonnistui',
    });
  }

  profileUpdateError() {
    this.error({
      title: 'Virhe',
      description: 'Profiilin päivittäminen epäonnistui.',
    });
  }

  loginError(message?: string) {
    this.error({
      title: 'Virhe',
      description: message || 'Kirjautuminen epäonnistui. Yritä uudelleen.',
    });
  }

  authError() {
    this.error({
      title: 'Virhe',
      description: 'Sinun täytyy olla kirjautuneena',
    });
  }

  aiError(message?: string) {
    this.error({
      title: 'Virhe',
      description: message || 'Tapahtui odottamaton virhe',
    });
  }

  checkInError(message?: string) {
    this.error({
      title: 'Virhe',
      description: message || 'Check-in epäonnistui',
    });
  }
}

// Export a singleton instance
export const notificationService = new NotificationService();
