import type { ImportWarning } from "../../domain/entities/ImportWarning";
import type { Translations } from "./fr";
import { LAB_CATEGORIES_EN, LAB_EXPLANATIONS_EN, LAB_NAMES_EN } from "./labEn";

const labName = (labKey: string): string => LAB_NAMES_EN[labKey] ?? labKey;

const formatWarning = (warning: ImportWarning): string => {
  switch (warning.code) {
    case "outOfList":
      return `Out of list: ${warning.name} = ${warning.printed} (not stored)`;
    case "unreadableValue":
      return `${labName(warning.labKey)}: value "${
        warning.rawValue
      }" could not be read, not stored`;
    case "missingUnit":
      return `${labName(warning.labKey)}: no unit printed, assumed ${
        warning.unit
      } — please verify`;
    case "unconvertibleUnit":
      return `${labName(warning.labKey)}: unit "${
        warning.rawUnit
      }" cannot be converted to ${warning.unit}, value not stored`;
    case "comparator":
      return `${labName(warning.labKey)}: value "${
        warning.rawValue
      }" read with a comparator, stored as ${warning.value} — please verify`;
    case "conflict":
      return `${labName(warning.labKey)}: conflicting values across pages ("${
        warning.first
      }" then "${warning.second}"), first kept — please verify`;
    case "unreadableDate":
      return `Collection date "${warning.rawDate}" could not be read: today's date is prefilled — please verify`;
    case "missingDate":
      return "No collection date read on the document: today's date is prefilled — please verify";
  }
};

const plural = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;

export const en: Translations = {
  // Jour avant le mois, comme sur les axes des graphiques.
  locale: "en-GB",
  common: {
    error: "Error",
    unknownError: "Unknown error",
    cancel: "Cancel",
    save: "Save",
    done: "Done",
    confirm: "Confirm",
    edit: "Edit",
    delete: "Delete",
    close: "Close",
    back: "Back",
    pageNotFound: "Page not found",
    backHome: "Back to home",
    initFailed:
      "The app could not start. Your reports have not been deleted. Close it, then open it again.",
  },
  tabs: {
    home: "Home",
    charts: "Charts",
    upload: "Import",
    search: "Search",
  },
  settings: {
    title: "Settings",
    account: "Account",
    data: "Data",
    support: "Support",
    profile: "Profile",
    language: "Language",
    sync: "Sync",
    database: "Database",
    privacy: "Privacy",
    contribute: "Improve reading",
    help: "Help center",
    about: "About",
  },
  language: {
    system: "Phone language",
    description: "The phone's language is used unless you choose one.",
  },
  home: {
    hello: "Hello,",
    you: "you",
    years: "yrs",
    female: "F",
    male: "M",
    analyses: (count) => (count === 1 ? "report" : "reports"),
    allAnalyses: "My reports",
    imported: (count) => plural(count, "saved report", "saved reports"),
    pinned: "Pinned charts",
    noPinned: "No pinned chart. Pin your favorite markers from the Charts tab.",
    browseCharts: "Browse charts",
    noAnalysis: "No report yet",
    noAnalysisHint: "Import a blood test to get started.",
    importReport: "Import a report",
  },
  balance: {
    label: "Indicator",
    title: "Biological balance",
    subtitle: "How your imbalance score changes over time",
    current: "current",
    zone: (max) => `Balance zone (≤ ${max})`,
    lowerIsBetter: "Lower is better",
    openInfo: "Understand this indicator",
    infoTitle: "Biological Balance Index",
    shownRange: "Period shown",
    ranges: { "6M": "6 mo", Y: "1 yr", "3Y": "3 yrs", Max: "Max" },
    infoBefore: "The index reflects the overall state of your results. Stay",
    infoThreshold: (max) => `below ${max}`,
    infoAfter: "to be in the balance zone.",
    infoDetail:
      "The lower the index, the more balanced your results. Every marker outside its reference range raises the score.",
  },
  analysis: {
    confidence: {
      high: "High confidence",
      medium: "Medium confidence",
      low: "Low confidence",
    },
    newTitle: "New report",
    manualEntry: "Manual entry",
    detailTitle: "Report details",
    fallback: "Report",
    date: "Report date",
    range: (range) => `Range: ${range}`,
    unitOf: (name) => `Unit of ${name}`,
    markers: (count) => plural(count, "marker", "markers"),
    outOfRange: (count) => `${count} out of range`,
    normal: "Normal",
    outOfRangeTag: "out of range",
    verifyBeforeSaving: "Please verify before saving",
    valueRequired: "Enter at least one value.",
    invalidValue: (name) => `The value of "${name}" is not a number.`,
    saveError: "The report could not be saved.",
    loadError: "The report could not be loaded.",
    notFound: "Report not found.",
    empty: "No report yet. Import a document or enter your values.",
    deleteAction: "Delete this report",
    deleteConfirm:
      "Are you sure you want to delete this report? This cannot be undone.",
    deleteError: "The report could not be deleted.",
  },
  charts: {
    title: "Charts",
    subtitle: "Changes over time",
    timeRange: "Period shown",
    ranges: {
      "3M": "3 months",
      "6M": "6 months",
      "1Y": "1 year",
      "3Y": "3 years",
      Tout: "All",
    },
    min: "Min",
    average: "Avg",
    max: "Max",
    latest: "Latest:",
    range: (min, max) => `range ${min}–${max}`,
    pin: "Pin",
    pinned: "Pinned",
    pinMarker: (name) => `Pin ${name}`,
    unpinMarker: (name) => `Unpin ${name}`,
    loadError: "The charts could not be loaded.",
    noDataTitle: "No data",
    noDataHint: "No result in this period. Try a longer one.",
    aboutMarker: "About this marker",
    noDescription: "No description available.",
    normalRange: "Normal range",
    disclaimer:
      "For educational purposes. For any medical question, consult a professional.",
  },
  search: {
    placeholder: "Search for a marker…",
    clear: "Clear search",
    hintTitle: "Find a marker",
    hint: 'Search by name or description, for example "iron" or "liver".',
    noResults: "No results",
    noResultsHint:
      "Try another term. Only markers from your reports are shown.",
  },
  upload: {
    title: "New report",
    choose: "Choose how to import",
    aiTitle: "AI import",
    aiText:
      "Choose a PDF or a photo: the date and markers are read directly on your phone.",
    aiTags: ["On device", "PDF", "Photo"],
    manualTitle: "Manual entry",
    manualText:
      "Enter each value yourself. Best when you don't have the document.",
    manualTags: ["Full control"],
    footer: "Your data stays on your device.",
    importSubtitle:
      "The document is read on your device and never sent anywhere. You check the values before saving them.",
    noModel:
      "The reading model is not included in this version yet. You can enter your results manually.",
    selectTitle: "Choose a document",
    selectHint: "Blood test, biochemistry, lipids…",
    selectPdf: "Select a PDF",
    choosePhoto: "Choose a photo",
    verifyTitle: "Verify import",
    readError: "The document could not be read.",
  },
  profile: {
    title: "Profile",
    subtitle: "Personal information",
    createTitle: "Create my profile",
    createSubtitle:
      "This information is used to compute your reference ranges.",
    usage: "Used to compute the reference ranges that fit your profile.",
    changePhoto: "Change photo",
    firstName: "First name",
    firstNamePlaceholder: "Your first name",
    lastName: "Last name",
    lastNamePlaceholder: "Your last name",
    birthDate: "Date of birth",
    age: (age) => `${age} years old`,
    gender: "Biological sex",
    genderNote: "Only used to compute medical reference ranges.",
    male: "Male",
    female: "Female",
    saved: "Profile saved.",
    saveError: (detail) => `The profile could not be saved: ${detail}`,
    loadError: "The profile could not be loaded.",
    firstNameRequired: "First name is required.",
    lastNameRequired: "Last name is required.",
    permissionDenied: "Access to your photos was denied.",
  },
  database: {
    subtitle: "Local SQLite storage",
    localOnly:
      "Your reports are stored in an encrypted database (SQLCipher) on your device. They only leave it if you start a sync.",
    information: "Information",
    storage: "Storage",
    storageDetail: "Encrypted SQLite",
    location: "Location",
    locationDetail: "This device only",
    dangerZone: "Danger zone",
    warning: "Resetting permanently deletes all reports and your profile.",
    reset: "Reset database",
    resetting: "Resetting…",
    confirmTitle: "Reset the database",
    confirmMessage:
      "All your reports and your profile will be deleted. This cannot be undone.",
    confirm: "Reset",
    completed: "Database reset. Restarting…",
    failed: (detail) => `The database could not be reset: ${detail}`,
  },
  help: {
    subtitle: "Support and documents",
    importSection: "Import",
    formats: "Accepted documents",
    formatsDetail: "PDF and photos",
    contact: "Contact",
    email: "Send an email",
    legal: "Legal",
    privacySecurity: "Privacy and security",
  },
  about: {
    version: (version) => `Version ${version}`,
    storage: "Data stored locally · Encrypted SQLite",
    description:
      "Héméa helps you follow your lab results over time. Import your reports, read directly on your phone, or enter your values. Your data stays on your device.",
    creator: "Creator",
    technical: "Technical",
    encrypted: "Encrypted with SQLCipher",
    reading: "Document reading",
    onDevice: "On device",
    footer: "Not a medical application",
  },
  privacy: {
    subtitle: "How your data is protected",
    sections: [
      {
        title: "Local storage only",
        text: "Your reports and personal data are kept only on your device. No health data is stored in the cloud.",
      },
      {
        title: "Document reading",
        text: "Your PDFs and photos are read on your device and are never sent anywhere. The model that reads them ships inside the app.",
      },
      {
        title: "Reading measurements",
        text: "The duration and outcome of your latest readings stay on your device. You can turn them off, or email them to us, from “Improve reading”.",
      },
      {
        title: "Encrypted database",
        text: "Your local database is encrypted with SQLCipher. Your data stays protected even if someone gets access to your device's files.",
      },
      {
        title: "Sync",
        text: "It only starts when you turn it on. Data goes directly from one device to the other, without extra encryption: use a Wi-Fi network you trust.",
      },
    ],
    documents: "Documents",
    policy: "Privacy policy",
    openInBrowser: "Open in browser",
    disclaimer:
      "This app is not a medical device. The information is provided for guidance only.",
  },
  contribute: {
    subtitle: "Help us improve the model",
    sections: [
      {
        title: "Why contribute?",
        text: "The model reads your documents directly on your device. Its speed varies from one device to another: your measurements help us improve it where it is slow or fails.",
      },
      {
        title: "What you share",
        text: "Your device model and memory, the system and app versions, and for your latest readings: the outcome, the number of pages and words, and the durations. Not your documents, your results or your profile.",
      },
      {
        title: "How it works",
        text: "The app prepares an email that you can review and edit. Nothing leaves your device until you send it yourself. We will see your email address, as with any message. Do not attach your lab reports.",
      },
    ],
    keepStats: "Keep reading measurements",
    keepStatsHint:
      "On this device only. Turning this off deletes the measurements already kept.",
    preview: "Email content",
    openDraft: "Prepare the email",
    empty:
      "No measurements yet. They will appear after your first document reading.",
    noMailTitle: "No email app",
    noMailText: (email) =>
      `You can copy the content shown and send it to ${email}.`,
    emailSubject: "Héméa: reading measurements",
    emailIntro: "Hello, here are the reading measurements from my device.",
    device: "Device:",
    memory: (gigabytes) => `${gigabytes} GB`,
    system: "System:",
    app: "App version:",
    model: "Model version:",
    reading: (index) => `Reading ${index}:`,
    size: (pages, words) => `pages: ${pages ?? "–"}, words: ${words ?? "–"}`,
    text: "text reading:",
    loading: "model loading:",
    analysis: "analysis:",
    outcomes: {
      completed: "completed",
      interrupted: "interrupted",
      textFailed: "text reading failed",
      modelFailed: "model failed",
    },
  },
  sync: {
    subtitle: "Between devices on the same network",
    initializing: "Initializing…",
    enabled: "Sync is on",
    disabled: "Sync is off",
    thisDevice: "This device",
    device: "Device",
    devices: "Devices found on the network",
    pair: "Pair",
    enableHint: "Turn on sync to look for devices.",
    noDevice: "No device found on this network.",
    chooseRole:
      "Choose the role of this device. Receiving replaces all the data it contains.",
    send: "Send my data",
    receive: "Receive data",
    waitingReceiver:
      "This device is ready to send.\nWaiting for the receiver to connect…",
    receiverReady: "Receiver connected. Ready to send.",
    start: "Start sync",
    waitingSender: "Connected. Waiting for the transfer to start…",
    connectError: "Could not connect to the device.",
    initError: (detail) => `Sync could not be prepared: ${detail}`,
    privacyBefore: "Sync runs",
    privacyDirect: "directly between your devices",
    privacyAfter:
      ", without any server. Data is not encrypted during the transfer: use a Wi-Fi network you trust.",
  },
  lab: {
    name: labName,
    category: (category) => LAB_CATEGORIES_EN[category] ?? category,
    explanation: (labKey) => LAB_EXPLANATIONS_EN[labKey],
  },
  status: (message) => message,
  warning: formatWarning,
};
