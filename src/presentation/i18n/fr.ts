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
  "Listening for devices": "À l'écoute des appareils proches",
  "Sync service stopped": "Synchronisation désactivée",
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
  "Failed to connect to device": "La connexion à l'appareil a échoué",
  "The received data is not a Héméa backup":
    "Les données reçues ne viennent pas de Héméa. Rien n'a été modifié.",
  "The other device has no analyses to send":
    "L'autre appareil n'a aucune analyse à envoyer. Rien n'a été modifié.",
  "Failed to parse received data": "Les données reçues sont illisibles",
};

/** Débuts de messages d'erreur, suivis d'un détail technique laissé tel quel. */
const STATUS_PREFIXES: Record<string, string> = {
  "Sync failed: ": "Échec de la synchronisation : ",
  "Failed to send data: ": "L'envoi a échoué : ",
  "Failed to receive data: ": "La réception a échoué : ",
  "Failed to import received data: ": "L'import des données a échoué : ",
  "Network error: ": "Erreur réseau : ",
};

const translateStatus = (message: string): string => {
  const prefix = Object.keys(STATUS_PREFIXES).find((start) =>
    message.startsWith(start)
  );
  return prefix
    ? STATUS_PREFIXES[prefix] + message.slice(prefix.length)
    : STATUS_MESSAGES[message] ?? message;
};

const plural = (count: number, one: string, many: string): string =>
  `${count} ${count > 1 ? many : one}`;

/** Langue de référence : `en.ts` doit avoir exactement la même forme. */
export const fr = {
  locale: "fr-FR",
  common: {
    error: "Erreur",
    unknownError: "Erreur inconnue",
    cancel: "Annuler",
    save: "Enregistrer",
    done: "Terminé",
    confirm: "Confirmer",
    edit: "Modifier",
    delete: "Supprimer",
    close: "Fermer",
    back: "Retour",
    pageNotFound: "Page introuvable",
    backHome: "Retour à l'accueil",
    initFailed:
      "L'application n'a pas pu démarrer. Vos analyses n'ont pas été effacées. Fermez-la puis ouvrez-la à nouveau.",
  },
  tabs: {
    home: "Accueil",
    charts: "Graphiques",
    upload: "Importer",
    search: "Rechercher",
  },
  settings: {
    title: "Réglages",
    account: "Compte",
    data: "Données",
    support: "Assistance",
    profile: "Profil",
    language: "Langue",
    sync: "Synchronisation",
    database: "Base de données",
    privacy: "Confidentialité",
    contribute: "Améliorer la lecture",
    help: "Centre d'aide",
    about: "À propos",
  },
  language: {
    system: "Langue du téléphone",
    description:
      "La langue du téléphone est utilisée si vous n'en choisissez pas.",
  },
  home: {
    hello: "Bonjour,",
    you: "vous",
    years: "ans",
    female: "F",
    male: "M",
    analyses: (count: number): string => (count > 1 ? "analyses" : "analyse"),
    allAnalyses: "Mes analyses",
    imported: (count: number) =>
      plural(count, "bilan enregistré", "bilans enregistrés"),
    pinned: "Graphiques épinglés",
    noPinned:
      "Aucun graphique épinglé. Épinglez vos marqueurs préférés depuis l'onglet Graphiques.",
    browseCharts: "Parcourir les graphiques",
    noAnalysis: "Aucune analyse",
    noAnalysisHint: "Importez un bilan sanguin pour commencer.",
    importReport: "Importer un bilan",
  },
  balance: {
    label: "Indicateur",
    title: "Équilibre biologique",
    subtitle: "Évolution de votre score de déséquilibre",
    current: "actuel",
    zone: (max: string) => `Zone d'équilibre (≤ ${max})`,
    lowerIsBetter: "Plus bas = meilleur",
    openInfo: "Comprendre cet indicateur",
    infoTitle: "Indice d'Équilibre Biologique",
    shownRange: "Plage affichée",
    ranges: { "6M": "6 mois", Y: "1 an", "3Y": "3 ans", Max: "Max" },
    infoBefore: "L'IEB représente l'état global de vos analyses. Restez",
    infoThreshold: (max: string) => `en dessous de ${max}`,
    infoAfter: "pour être dans la zone d'équilibre.",
    infoDetail:
      "Plus l'indice est bas, plus vos résultats sont équilibrés. Chaque marqueur hors de sa plage de référence contribue à augmenter le score.",
  },
  analysis: {
    confidence: {
      high: "Confiance haute",
      medium: "Confiance moyenne",
      low: "Confiance faible",
    },
    newTitle: "Nouvelle analyse",
    manualEntry: "Saisie manuelle",
    detailTitle: "Détail du bilan",
    fallback: "Analyse",
    date: "Date du bilan",
    range: (range: string) => `Plage : ${range}`,
    unitOf: (name: string) => `Unité de ${name}`,
    markers: (count: number) => plural(count, "marqueur", "marqueurs"),
    outOfRange: (count: number) => `${count} hors norme`,
    normal: "Normal",
    outOfRangeTag: "hors plage",
    verifyBeforeSaving: "À vérifier avant d'enregistrer",
    valueRequired: "Entrez au moins une valeur.",
    invalidValue: (name: string) =>
      `La valeur de « ${name} » n'est pas un nombre.`,
    saveError: "L'analyse n'a pas pu être enregistrée.",
    loadError: "L'analyse n'a pas pu être chargée.",
    notFound: "Analyse introuvable.",
    empty: "Aucune analyse. Importez un document ou saisissez vos valeurs.",
    deleteAction: "Supprimer cette analyse",
    deleteConfirm:
      "Voulez-vous vraiment supprimer cette analyse ? Cette action est définitive.",
    deleteError: "L'analyse n'a pas pu être supprimée.",
  },
  charts: {
    title: "Graphiques",
    subtitle: "Évolution dans le temps",
    timeRange: "Période affichée",
    ranges: {
      "3M": "3 mois",
      "6M": "6 mois",
      "1Y": "1 an",
      "3Y": "3 ans",
      Tout: "Tout",
    },
    min: "Min",
    average: "Moy",
    max: "Max",
    latest: "Dernier :",
    range: (min: number, max: number) => `plage ${min}–${max}`,
    pin: "Épingler",
    pinned: "Épinglé",
    pinMarker: (name: string) => `Épingler ${name}`,
    unpinMarker: (name: string) => `Désépingler ${name}`,
    loadError: "Les graphiques n'ont pas pu être chargés.",
    noDataTitle: "Aucune donnée",
    noDataHint: "Aucun résultat sur cette période. Essayez-en une plus longue.",
    aboutMarker: "À propos du marqueur",
    noDescription: "Aucune description disponible.",
    normalRange: "Plage normale",
    disclaimer:
      "Information à but pédagogique. Pour toute question médicale, consultez un professionnel.",
  },
  search: {
    placeholder: "Rechercher un marqueur…",
    clear: "Effacer la recherche",
    hintTitle: "Trouver un marqueur",
    hint: "Cherchez par nom ou par description, par exemple « fer » ou « foie ».",
    noResults: "Aucun résultat",
    noResultsHint:
      "Essayez un autre terme. Seuls les marqueurs de vos bilans apparaissent.",
  },
  upload: {
    title: "Nouvelle analyse",
    choose: "Choisissez votre méthode d'import",
    aiTitle: "Import par IA",
    aiText:
      "Choisissez un PDF ou une photo : la date et les marqueurs sont lus directement sur votre téléphone.",
    aiTags: ["Sur l'appareil", "PDF", "Photo"],
    manualTitle: "Saisie manuelle",
    manualText:
      "Entrez vous-même chaque valeur. Idéal si vous n'avez pas le document.",
    manualTags: ["Plein contrôle"],
    footer: "Vos données restent sur votre appareil.",
    importSubtitle:
      "Le document est lu sur votre appareil et n'est jamais envoyé. Vous vérifiez les valeurs avant de les enregistrer.",
    noModel:
      "Le modèle de lecture n'est pas encore inclus dans cette version. Vous pouvez saisir vos résultats manuellement.",
    selectTitle: "Choisissez un document",
    selectHint: "Bilan sanguin, biochimie, lipides…",
    selectPdf: "Choisir un PDF",
    choosePhoto: "Choisir une photo",
    verifyTitle: "Vérifier l'import",
    readError: "Le document n'a pas pu être lu.",
  },
  profile: {
    title: "Profil",
    subtitle: "Informations personnelles",
    createTitle: "Créer mon profil",
    createSubtitle:
      "Ces informations permettent de calculer vos plages de référence.",
    usage:
      "Utilisées pour calculer les plages de référence adaptées à votre profil.",
    changePhoto: "Changer la photo",
    firstName: "Prénom",
    firstNamePlaceholder: "Votre prénom",
    lastName: "Nom",
    lastNamePlaceholder: "Votre nom",
    birthDate: "Date de naissance",
    age: (age: number) => `${age} ans`,
    gender: "Sexe biologique",
    genderNote: "Pour le calcul des plages de référence médicales uniquement.",
    male: "Homme",
    female: "Femme",
    saved: "Profil enregistré.",
    saveError: (detail: string) =>
      `Le profil n'a pas pu être enregistré : ${detail}`,
    loadError: "Le profil n'a pas pu être chargé.",
    firstNameRequired: "Le prénom est obligatoire.",
    lastNameRequired: "Le nom est obligatoire.",
    permissionDenied: "L'accès à vos photos a été refusé.",
  },
  database: {
    subtitle: "Stockage local SQLite",
    localOnly:
      "Vos analyses sont stockées dans une base chiffrée (SQLCipher), sur votre appareil. Elles n'en sortent que si vous lancez une synchronisation.",
    information: "Informations",
    storage: "Stockage",
    storageDetail: "SQLite chiffrée",
    location: "Emplacement",
    locationDetail: "Appareil uniquement",
    dangerZone: "Zone de danger",
    warning:
      "La réinitialisation supprime définitivement toutes les analyses et votre profil.",
    reset: "Réinitialiser la base",
    resetting: "Réinitialisation en cours…",
    confirmTitle: "Réinitialiser la base de données",
    confirmMessage:
      "Toutes vos analyses et votre profil seront supprimés. Cette action est définitive.",
    confirm: "Réinitialiser",
    completed: "Base de données réinitialisée. Redémarrage…",
    failed: (detail: string) =>
      `La base n'a pas pu être réinitialisée : ${detail}`,
  },
  help: {
    subtitle: "Support et documents",
    importSection: "Import",
    formats: "Documents acceptés",
    formatsDetail: "PDF et photos",
    contact: "Contact",
    email: "Envoyer un e-mail",
    legal: "Légal",
    privacySecurity: "Confidentialité et sécurité",
  },
  about: {
    version: (version: string) => `Version ${version}`,
    storage: "Données stockées localement · SQLite chiffrée",
    description:
      "Héméa vous permet de suivre vos analyses biologiques dans le temps. Importez vos bilans, lus directement sur votre téléphone, ou saisissez vos valeurs. Vos données restent sur votre appareil.",
    creator: "Créateur",
    technical: "Technique",
    encrypted: "Chiffrée par SQLCipher",
    reading: "Lecture des documents",
    onDevice: "Sur l'appareil",
    footer: "Application non médicale",
  },
  privacy: {
    subtitle: "Protection de vos données",
    sections: [
      {
        title: "Stockage local uniquement",
        text: "Vos analyses et vos données personnelles sont conservées uniquement sur votre appareil. Aucune donnée de santé n'est stockée dans le cloud.",
      },
      {
        title: "Lecture des documents",
        text: "Vos PDF et vos photos sont lus sur votre appareil et ne sont jamais envoyés. Le modèle qui les lit est inclus dans l'application.",
      },
      {
        title: "Mesures de lecture",
        text: "La durée et le résultat de vos dernières lectures restent sur votre appareil. Vous pouvez les désactiver, ou nous les envoyer par e-mail, depuis « Améliorer la lecture ».",
      },
      {
        title: "Base chiffrée",
        text: "Votre base de données locale est chiffrée par SQLCipher. Vos données restent protégées même si quelqu'un accède aux fichiers de votre appareil.",
      },
      {
        title: "Synchronisation",
        text: "Elle ne démarre que si vous l'activez. Les données passent directement d'un appareil à l'autre, sans chiffrement supplémentaire : utilisez un réseau Wi-Fi de confiance.",
      },
    ],
    documents: "Documents",
    policy: "Politique de confidentialité",
    openInBrowser: "Ouvrir dans le navigateur",
    disclaimer:
      "Cette application n'est pas un dispositif médical. Les informations sont données à titre indicatif uniquement.",
  },
  contribute: {
    subtitle: "Aidez-nous à améliorer le modèle",
    sections: [
      {
        title: "Pourquoi contribuer ?",
        text: "Le modèle lit vos documents directement sur votre appareil. Sa vitesse change d'un appareil à l'autre : vos mesures nous aident à l'améliorer là où il est lent ou échoue.",
      },
      {
        title: "Ce que vous partagez",
        text: "Le modèle et la mémoire de votre appareil, les versions du système et de l'app, et pour vos dernières lectures : le résultat, le nombre de pages et de mots, et les durées. Ni vos documents, ni vos résultats, ni votre profil.",
      },
      {
        title: "Comment ça marche",
        text: "L'app prépare un e-mail que vous pouvez relire et modifier. Rien ne part tant que vous ne l'envoyez pas vous-même. Nous verrons votre adresse e-mail, comme pour tout message. N'y joignez pas vos analyses.",
      },
    ],
    keepStats: "Garder les mesures de lecture",
    keepStatsHint:
      "Sur cet appareil uniquement. Désactiver efface les mesures déjà gardées.",
    preview: "Contenu de l'e-mail",
    openDraft: "Préparer l'e-mail",
    empty:
      "Aucune mesure pour l'instant. Elles apparaîtront après votre première lecture de document.",
    noMailTitle: "Aucune app d'e-mail",
    noMailText: (email: string) =>
      `Vous pouvez copier le contenu affiché et l'envoyer à ${email}.`,
    emailSubject: "Héméa : mesures de lecture",
    emailIntro: "Bonjour, voici les mesures de lecture de mon appareil.",
    device: "Appareil :",
    memory: (gigabytes: number) => `${gigabytes} Go`,
    system: "Système :",
    app: "Version de l'app :",
    model: "Version du modèle :",
    reading: (index: number) => `Lecture ${index} :`,
    size: (pages?: number, words?: number) =>
      `pages : ${pages ?? "–"}, mots : ${words ?? "–"}`,
    text: "lecture du texte :",
    loading: "chargement du modèle :",
    analysis: "analyse :",
    outcomes: {
      completed: "terminée",
      interrupted: "interrompue",
      textFailed: "échec de la lecture du texte",
      modelFailed: "échec du modèle",
    },
  },
  sync: {
    subtitle: "Entre appareils, sur le même réseau",
    initializing: "Initialisation…",
    enabled: "Synchronisation active",
    disabled: "Synchronisation désactivée",
    thisDevice: "Cet appareil",
    device: "Appareil",
    devices: "Appareils détectés sur le réseau",
    pair: "Appairer",
    enableHint: "Activez la synchronisation pour rechercher des appareils.",
    noDevice: "Aucun appareil détecté sur ce réseau.",
    chooseRole:
      "Choisissez le rôle de cet appareil. Recevoir remplace toutes les données qu'il contient.",
    send: "Envoyer mes données",
    receive: "Recevoir les données",
    waitingReceiver:
      "Cet appareil est prêt à envoyer.\nEn attente de la connexion du destinataire…",
    receiverReady: "Destinataire connecté. Prêt à envoyer.",
    start: "Lancer la synchronisation",
    waitingSender: "Connecté. En attente du début de l'envoi…",
    connectError: "La connexion à l'appareil a échoué.",
    initError: (detail: string) =>
      `La synchronisation n'a pas pu être préparée : ${detail}`,
    privacyBefore: "La synchronisation se fait",
    privacyDirect: "directement entre vos appareils",
    privacyAfter:
      ", sans passer par un serveur. Les données ne sont pas chiffrées pendant l'envoi : utilisez un réseau Wi-Fi de confiance.",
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
