import { LAB_VALUE_EXPLANATIONS } from "../../config/LabConfig";
import type { ImportWarning } from "../../domain/entities/ImportWarning";

const verify = "à vérifier";

const formatWarning = (warning: ImportWarning): string => {
  switch (warning.code) {
    case "outOfList":
      return `Hors liste : ${warning.name} = ${warning.printed} (non enregistré)`;
    case "unreadableValue":
      return `${warning.labKey} : valeur « ${warning.rawValue} » illisible, non enregistrée`;
    case "missingUnit":
      return `${warning.labKey} : aucune unité imprimée, ${warning.unit} supposé — ${verify}`;
    case "unconvertibleUnit":
      return `${warning.labKey} : unité « ${warning.rawUnit} » impossible à convertir en ${warning.unit}, valeur non enregistrée`;
    case "comparator":
      return `${warning.labKey} : valeur « ${warning.rawValue} » lue avec un comparateur, enregistrée comme ${warning.value} — ${verify}`;
    case "conflict":
      return `${warning.labKey} : valeurs différentes selon les pages (« ${warning.first} » puis « ${warning.second} »), première gardée — ${verify}`;
    case "unreadableDate":
      return `Date de prélèvement « ${warning.rawDate} » illisible : la date du jour est préremplie — ${verify}`;
    case "missingDate":
      return `Aucune date de prélèvement lue sur le document : la date du jour est préremplie — ${verify}`;
  }
};

/** Messages émis en anglais par le domaine, pendant la lecture et la synchronisation. */
const STATUS_MESSAGES: Record<string, string> = {
  "Reading text from PDF": "Lecture du texte du PDF",
  "Reading text from image": "Lecture du texte de la photo",
  "Analyzing results": "Analyse des résultats",
  "Saving analysis": "Enregistrement de l'analyse",
  "Waiting for receiver to connect": "En attente de la connexion du receveur",
  "Scanning for sender devices": "Recherche des appareils émetteurs",
  "Connected to sender, waiting for data":
    "Connecté à l'émetteur, en attente des données",
  "Sync stopped": "Synchronisation arrêtée",
  "Receiver connected, ready to send data":
    "Receveur connecté, prêt à envoyer les données",
  "Device disconnected": "Appareil déconnecté",
  "Preparing data to send": "Préparation des données à envoyer",
  "Data sent successfully": "Données envoyées",
  "Processing profile image": "Traitement de la photo de profil",
  "Waiting to receive data": "En attente des données",
  "Receiving data": "Réception des données",
  "Preparing database for sync": "Préparation de la base de données",
  "Importing biological analyses": "Import des analyses",
  "Importing user profile": "Import du profil",
  "Data received and imported successfully": "Données reçues et importées",
  "Saving profile image": "Enregistrement de la photo de profil",
  "Preparing export file": "Préparation du fichier à exporter",
  "Opening share sheet": "Ouverture du partage",
  "Data exported successfully": "Données exportées",
  "Opening file picker": "Ouverture du choix de fichier",
  "Reading file": "Lecture du fichier",
  "Processing data": "Traitement des données",
  "Failed to connect to device": "La connexion à l'appareil a échoué",
  "Starting data transfer": "Début du transfert",
  "Sending data to receiver": "Envoi des données au receveur",
  "Data transfer completed": "Transfert terminé",
  "Failed to parse received data": "Les données reçues sont illisibles",
};

/** Débuts de messages d'erreur, suivis d'un détail technique laissé tel quel. */
const STATUS_PREFIXES: Record<string, string> = {
  "Sync failed: ": "Échec de la synchronisation : ",
  "Failed to send data: ": "L'envoi a échoué : ",
  "Failed to receive data: ": "La réception a échoué : ",
  "Failed to import received data: ": "L'import des données a échoué : ",
  "Export failed: ": "L'export a échoué : ",
  "Import failed: ": "L'import a échoué : ",
};

const translateStatus = (message: string): string => {
  const prefix = Object.keys(STATUS_PREFIXES).find((start) =>
    message.startsWith(start)
  );
  return prefix
    ? STATUS_PREFIXES[prefix] + message.slice(prefix.length)
    : STATUS_MESSAGES[message] ?? message;
};

/** Langue de référence : `en.ts` doit avoir exactement la même forme. */
export const fr = {
  locale: "fr-FR",
  common: {
    error: "Erreur",
    unknownError: "Erreur inconnue",
    cancel: "Annuler",
    save: "Enregistrer",
    done: "Terminé",
    close: "Fermer",
    edit: "Modifier",
    delete: "Supprimer",
    retry: "Réessayer",
    back: "Retour",
    pullToRefresh: "Tirez pour actualiser...",
    search: "Rechercher...",
    notInitialized: "L'application n'est pas correctement initialisée",
    initFailed:
      "L'application n'a pas pu démarrer. Fermez-la puis ouvrez-la à nouveau.",
  },
  tabs: {
    home: "Accueil",
    upload: "Importer",
    charts: "Graphiques",
  },
  titles: {
    allAnalyses: "Toutes les analyses",
    analysisDetails: "Détail de l'analyse",
    settings: "Réglages",
    helpCenter: "Centre d'aide",
    privacySecurity: "Confidentialité et sécurité",
    about: "À propos",
    privacyPolicy: "Politique de confidentialité",
    database: "Base de données",
    profile: "Profil",
    sync: "Synchronisation",
    language: "Langue",
    aiImport: "Import par IA",
  },
  settings: {
    profileSection: "Profil",
    configurationSection: "Configuration",
    supportSection: "Assistance",
  },
  language: {
    system: "Langue du téléphone",
    description:
      "La langue du téléphone est utilisée si vous n'en choisissez pas.",
  },
  home: {
    age: (age: number | null) => `${age ?? "?"} ans`,
    analysisCount: (count: number) =>
      count > 1
        ? `${count} analyses enregistrées`
        : `${count} analyse enregistrée`,
    indexTitle: "Indice d'Équilibre Biologique",
    indexBefore: "* L'IEB représente l'état global de vos analyses. Restez",
    indexThreshold: "en dessous de 0,5",
    indexAfter:
      "pour être dans la zone normale. Plus l'indice est bas, plus vos résultats sont équilibrés.",
    showAll: "Afficher toutes les analyses",
    pinned: "📌 Épinglés",
    noRecentData: "Aucune donnée récente",
    noRecentDataHint:
      "Aucune donnée sur les 3 dernières années pour vos éléments épinglés.",
    noPinned: "Aucun élément épinglé",
    noPinnedHint:
      "Touchez « Modifier » pour choisir les analyses à afficher sur l'accueil.",
    notEnoughData: "Pas assez de données pour afficher le graphique.",
  },
  pinned: {
    title: "Épingler des métriques",
    selected: "Métriques sélectionnées",
    all: "Toutes les métriques",
    filter: "Filtrer les métriques...",
  },
  analysis: {
    confidence: {
      high: "Confiance haute",
      medium: "Confiance moyenne",
      low: "Confiance faible",
    },
    notAvailable: "Non disponible",
    normalRange: "Plage normale :",
    verifyBeforeSaving: "À vérifier avant d'enregistrer",
    saveError: "Les modifications n'ont pas pu être enregistrées",
    editTitle: "Modifier l'analyse",
    updated: "Analyse mise à jour",
    loadingAll: "Chargement de vos analyses...",
    loadingOne: "Chargement de l'analyse...",
    loadAllError: "Les analyses n'ont pas pu être chargées",
    loadOneError: "L'analyse n'a pas pu être chargée",
    notFound: "Analyse introuvable",
    noneTitle: "Aucune analyse",
    noneHint: "Importez un compte rendu pour commencer",
    importReport: "Importer un compte rendu",
    deleteTitle: "Supprimer l'analyse",
    deleteConfirm:
      "Voulez-vous vraiment supprimer cette analyse ? Cette action est définitive.",
    deleteError: "L'analyse n'a pas pu être supprimée",
  },
  charts: {
    ranges: { "1y": "1 an", "3y": "3 ans", "5y": "5 ans", Max: "Max" },
    allPeriod: "Toute la période",
    noExplanation: (name: string) =>
      `Aucune explication disponible pour ${name}`,
    latest: "Dernier",
    average: "Moyenne",
    max: "Max",
    measuredValue: "Valeur mesurée",
    normalRange: "Plage normale",
    currentNormalRange: "Plage normale actuelle :",
    rangeServiceError: "Les plages normales n'ont pas pu être chargées",
    search: "Rechercher un graphique...",
    loading: "Chargement des graphiques...",
    insufficientTitle: "Pas assez de données",
    insufficientHint:
      "Importez au moins 2 comptes rendus pour voir un graphique",
    noDataTitle: "Aucune donnée",
    noDataDescription: "Aucun graphique à afficher pour la période choisie.",
    currentRange: "Période actuelle :",
    tryOtherRange: "Essayez une autre période.",
    noResultsTitle: "Aucun résultat",
    noResultsDescription: "Aucun graphique ne correspond à votre recherche.",
    query: "Recherche :",
    tryOtherQuery: "Essayez un autre mot ou effacez la recherche.",
  },
  upload: {
    heading: "Comment voulez-vous importer ?",
    subheading: "Choisissez la méthode qui vous convient.",
    aiTitle: "Import par IA",
    aiSubtitle:
      "Importez un PDF ou une photo, lus directement sur votre téléphone.",
    recommended: "Recommandé",
    onDevice: "Sur l'appareil",
    manualTitle: "Import manuel",
    manualSubtitle: "Saisissez les valeurs vous-même, catégorie par catégorie.",
    fullControl: "Plein contrôle",
    footer: "Vous pouvez changer de méthode à tout moment.",
    enterManually: "Saisir manuellement",
    description:
      "Choisissez un PDF ou une photo de votre compte rendu. Il est lu sur votre appareil et n'est jamais envoyé ; vous vérifiez les valeurs avant de les enregistrer.",
    noModel:
      "Le modèle de lecture n'est pas encore inclus dans cette version. Vous pouvez saisir vos résultats manuellement.",
    selectPdf: "Choisir un PDF",
    choosePhoto: "Choisir une photo",
    verifyTitle: "Vérifier l'import",
    saved: "Analyse lue et enregistrée",
    readError: "Le document n'a pas pu être lu.",
  },
  profile: {
    createTitle: "Créez votre profil",
    createSubtitle:
      "Complétez votre profil pour continuer. Ces informations servent à calculer les plages normales de vos analyses.",
    title: "Votre profil",
    subtitle:
      "Ces informations servent à calculer les plages normales de vos analyses. Un profil est nécessaire pour utiliser l'application.",
    initializing: "Initialisation...",
    loading: "Chargement du profil...",
    addPhoto: "Ajouter une photo",
    changePhoto: "Changer la photo",
    personalInformation: "Informations personnelles",
    firstName: "Prénom",
    firstNamePlaceholder: "Entrez votre prénom",
    lastName: "Nom",
    lastNamePlaceholder: "Entrez votre nom",
    birthDate: "Date de naissance",
    selectDate: "Choisir une date",
    changeDate: "Touchez pour changer la date",
    age: (age: number) => `Âge : ${age}`,
    gender: "Sexe",
    genderNote: "Uniquement pour l'interprétation des analyses",
    male: "Homme",
    female: "Femme",
    continue: "Continuer",
    save: "Enregistrer le profil",
    saved: "Profil enregistré",
    saveError: (detail: string) =>
      `Le profil n'a pas pu être enregistré : ${detail}`,
    loadError: "Le profil n'a pas pu être chargé",
    repositoryError: "Erreur d'accès aux données",
    repositoryNotReady: "L'accès aux données n'est pas prêt",
    firstNameRequired: "Le prénom est obligatoire",
    lastNameRequired: "Le nom est obligatoire",
    birthDateRequired: "La date de naissance est obligatoire",
    genderRequired: "Indiquez votre sexe",
    permissionTitle: "Accès refusé",
    permissionMessage:
      "L'accès à vos photos est nécessaire pour ajouter une photo de profil",
  },
  database: {
    title: "Gestion de la base de données",
    description:
      "Réinitialisez la base pour supprimer toutes les analyses. Cette action est définitive.",
    warning:
      "La réinitialisation supprimera définitivement toutes vos analyses et tous vos comptes rendus.",
    reset: "Réinitialiser la base",
    resetting: "Réinitialisation...",
    confirmTitle: "Confirmer la réinitialisation",
    confirmMessage:
      "Toutes vos analyses seront supprimées. Cette action est définitive. Voulez-vous continuer ?",
    confirm: "Réinitialiser",
    completed: "Base de données réinitialisée.",
    reloading: "Base réinitialisée, rechargement de l'application...",
    failedTitle: "Échec de la réinitialisation",
    failedMessage: (detail: string) =>
      `La base n'a pas pu être réinitialisée : ${detail}`,
  },
  help: {
    title: "Besoin d'aide ?",
    description:
      "Pour toute question ou tout problème avec l'application, contactez notre équipe.",
    answer: "Nous vous répondrons dès que possible.",
  },
  about: {
    title: "À propos d'Héméa",
    license: "Licence",
    licenseText: "Cette application est distribuée sous licence MIT.",
    developer: "Développeur",
    createdBy: "Créée par Yann HALLOUARD",
    linkedIn: "Me retrouver sur LinkedIn",
    app: "L'application",
    appText:
      "Héméa vous aide à suivre et à visualiser vos résultats d'analyses au fil du temps, pour surveiller plus facilement vos données de santé.",
    version: "Version",
  },
  privacy: {
    localTitle: "Stockage local uniquement",
    localText:
      "Vos analyses et vos données personnelles sont conservées uniquement sur votre appareil. Aucune donnée de santé n'est envoyée ni stockée dans le cloud.",
    readingTitle: "Lecture des documents",
    readingText:
      "Vos PDF et vos photos sont lus sur votre appareil et ne sont jamais envoyés. Le modèle qui les lit est inclus dans l'application.",
    note: "Votre vie privée est notre priorité. L'application est conçue pour garder vos données de santé privées et protégées.",
    viewPolicy: "Voir la politique de confidentialité",
    openInBrowser: "Ouvrir dans le navigateur",
  },
  sync: {
    chooseMode: "Choisir le mode",
    chooseModeFile:
      "Exportez vos données dans un fichier à partager, ou importez un fichier reçu d'un autre appareil",
    chooseModeDevice: "Choisissez le rôle de cet appareil",
    export: "Exporter les données",
    send: "Envoyer les données",
    exportHint: "Enregistrez vos données dans un fichier et partagez-le",
    sendHint: "Partagez les données de cet appareil avec un autre",
    import: "Importer des données",
    receive: "Recevoir des données",
    importHint:
      "Choisissez un fichier exporté pour restaurer les données (remplace les données actuelles)",
    receiveHint:
      "Récupérez les données d'un autre appareil (remplace les données actuelles)",
    devices: "Appareils disponibles",
    searching: "Recherche d'appareils...",
    waitingReceiver: "En attente du receveur",
    waitingReceiverText:
      "Cet appareil est prêt à envoyer les données. En attente de la connexion d'un receveur...",
    received: "Données reçues !",
    sent: "Données envoyées !",
    failed: "Échec de la synchronisation",
    receiving: "Réception des données...",
    sending: "Envoi des données...",
    completeTitle: "Synchronisation terminée",
    errorTitle: "Erreur de synchronisation",
    percent: (progress: number) => `${progress} % effectués`,
    waitingData: "En attente des données",
    waitingDataText:
      "Connecté ! En attente du début de l'envoi par l'autre appareil...",
    ready: "Prêt à synchroniser",
    readyText: "Le receveur est connecté et prêt à recevoir vos données",
    start: "Lancer la synchronisation",
    initError: (detail: string) =>
      `La synchronisation n'a pas pu être préparée : ${detail}`,
    senderError: (detail: string) => `L'envoi n'a pas pu démarrer : ${detail}`,
    receiverError: (detail: string) =>
      `La réception n'a pas pu démarrer : ${detail}`,
    connectError: "La connexion à l'appareil a échoué",
    connectErrorDetail: (detail: string) => `La connexion a échoué : ${detail}`,
    startError: (detail: string) =>
      `La synchronisation n'a pas pu démarrer : ${detail}`,
    stopError: (detail: string) =>
      `La synchronisation n'a pas pu être arrêtée : ${detail}`,
  },
  lab: {
    name: (labKey: string): string => labKey,
    category: (category: string): string => category,
    explanation: (labKey: string): string | undefined =>
      LAB_VALUE_EXPLANATIONS[labKey],
  },
  status: translateStatus,
  warning: formatWarning,
};

export type Translations = typeof fr;
