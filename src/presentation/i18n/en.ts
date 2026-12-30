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

export const en: Translations = {
  // Jour avant le mois, comme sur les axes des graphiques.
  locale: "en-GB",
  common: {
    error: "Error",
    unknownError: "Unknown error",
    cancel: "Cancel",
    save: "Save",
    done: "Done",
    close: "Close",
    edit: "Edit",
    delete: "Delete",
    retry: "Try Again",
    back: "Go Back",
    pullToRefresh: "Pull to refresh...",
    search: "Search...",
    notInitialized: "Application is not properly initialized",
    initFailed: "Failed to initialize application. Please restart the app.",
  },
  tabs: { home: "Home", upload: "Upload", charts: "Charts" },
  titles: {
    allAnalyses: "All Analyses",
    analysisDetails: "Analysis Details",
    settings: "Settings",
    helpCenter: "Help Center",
    privacySecurity: "Privacy & Security",
    about: "About",
    privacyPolicy: "Privacy Policy",
    database: "Database Settings",
    profile: "User Profile",
    sync: "Device Sync",
    language: "Language",
    aiImport: "AI Import",
  },
  settings: {
    profileSection: "Profile",
    configurationSection: "Configuration",
    supportSection: "Support",
  },
  language: {
    system: "Phone language",
    description: "The phone's language is used unless you choose one.",
  },
  home: {
    age: (age) => `${age ?? "?"} years old`,
    analysisCount: (count) =>
      count === 1 ? "1 saved analysis" : `${count} saved analyses`,
    indexTitle: "Biological Balance Index",
    indexBefore:
      "* The index reflects the overall state of your analyses. Stay",
    indexThreshold: "below 0.5",
    indexAfter:
      "to be in the normal zone. The lower the index, the more balanced your results.",
    showAll: "Show all analyses",
    pinned: "📌 Pinned",
    noRecentData: "No Recent Data",
    noRecentDataHint:
      "No data available for the last 3 years for your pinned items.",
    noPinned: "No Pinned Items",
    noPinnedHint:
      'Tap "Edit" to select analyses to display on your home screen.',
    notEnoughData: "Not enough data to display chart.",
  },
  pinned: {
    title: "Pin metrics",
    selected: "Selected metrics",
    all: "All metrics",
    filter: "Filter metrics...",
  },
  analysis: {
    confidence: {
      high: "High confidence",
      medium: "Medium confidence",
      low: "Low confidence",
    },
    notAvailable: "Not available",
    normalRange: "Normal range:",
    verifyBeforeSaving: "Please verify before saving",
    saveError: "Failed to save changes",
    editTitle: "Edit Analysis",
    updated: "Analysis updated successfully",
    loadingAll: "Loading your analyses...",
    loadingOne: "Loading analysis details...",
    loadAllError: "Failed to load analyses",
    loadOneError: "Failed to load analysis details",
    notFound: "Analysis not found",
    noneTitle: "No analyses found",
    noneHint: "Upload a report to get started",
    importReport: "Upload Report",
    deleteTitle: "Delete Analysis",
    deleteConfirm:
      "Are you sure you want to delete this analysis? This action cannot be undone.",
    deleteError: "Failed to delete analysis",
  },
  charts: {
    ranges: { "1y": "1 yr", "3y": "3 yrs", "5y": "5 yrs", Max: "Max" },
    allPeriod: "Entire period",
    noExplanation: (name) => `No explanation available for ${name}`,
    latest: "Latest",
    average: "Average",
    max: "Max",
    measuredValue: "Measured Value",
    normalRange: "Normal Range",
    currentNormalRange: "Current normal range:",
    rangeServiceError: "Failed to initialize reference range service",
    search: "Search charts...",
    loading: "Loading charts...",
    insufficientTitle: "Insufficient Data",
    insufficientHint: "Upload at least 2 reports to see a chart",
    noDataTitle: "No Data Available",
    noDataDescription:
      "There are no charts to display for the selected time period.",
    currentRange: "Current time range:",
    tryOtherRange: "Try selecting a different time range.",
    noResultsTitle: "No Results Found",
    noResultsDescription: "No charts match your search criteria.",
    query: "Search query:",
    tryOtherQuery: "Try a different search term or clear the search.",
  },
  upload: {
    heading: "How do you want to import?",
    subheading: "Choose the method that suits you.",
    aiTitle: "AI import",
    aiSubtitle: "Import a PDF or a photo, read directly on your phone.",
    recommended: "Recommended",
    onDevice: "On device",
    manualTitle: "Manual import",
    manualSubtitle: "Enter the values yourself, category by category.",
    fullControl: "Full control",
    footer: "You can change method at any time.",
    enterManually: "Enter manually",
    description:
      "Choose a PDF or a photo of your lab report. It is read on your device and never sent anywhere; you verify the values before saving.",
    noModel:
      "The reading model is not included in this version yet. You can enter your results manually.",
    selectPdf: "Select a PDF",
    choosePhoto: "Choose a photo",
    verifyTitle: "Verify import",
    saved: "Analysis extracted and saved successfully",
    readError: "Failed to read the document.",
  },
  profile: {
    createTitle: "Create Your Profile",
    createSubtitle:
      "Please complete your profile to continue. This information is used to calculate appropriate reference ranges for your lab tests.",
    title: "Your Profile",
    subtitle:
      "This information is used to calculate appropriate reference ranges for your lab tests. A profile is required to use the app.",
    initializing: "Initializing...",
    loading: "Loading profile...",
    addPhoto: "Add Photo",
    changePhoto: "Change Photo",
    personalInformation: "Personal Information",
    firstName: "First Name",
    firstNamePlaceholder: "Enter your first name",
    lastName: "Last Name",
    lastNamePlaceholder: "Enter your last name",
    birthDate: "Date of Birth",
    selectDate: "Select Date",
    changeDate: "Tap to change date",
    age: (age) => `Age: ${age}`,
    gender: "Gender",
    genderNote: "For medical analysis purposes only",
    male: "Male",
    female: "Female",
    continue: "Continue",
    save: "Save Profile",
    saved: "Profile saved successfully",
    saveError: (detail) => `Could not save profile data: ${detail}`,
    loadError: "Could not load profile data",
    repositoryError: "Repository Initialization Error",
    repositoryNotReady: "Repository not initialized",
    firstNameRequired: "First name cannot be empty",
    lastNameRequired: "Last name cannot be empty",
    birthDateRequired: "Date of birth is required",
    genderRequired: "Please select a gender",
    permissionTitle: "Permission Denied",
    permissionMessage:
      "We need camera roll permission to upload a profile picture",
  },
  database: {
    title: "Database Management",
    description:
      "Reset the database to remove all analyses. This action cannot be undone.",
    warning:
      "Resetting the database will permanently delete all your analyses and reports.",
    reset: "Reset Database",
    resetting: "Resetting...",
    confirmTitle: "Confirm Reset",
    confirmMessage:
      "This will delete all your analyses. This action cannot be undone. Are you sure?",
    confirm: "Reset",
    completed: "Database reset completed.",
    reloading: "Database reset, reloading app...",
    failedTitle: "Reset Failed",
    failedMessage: (detail) => `Failed to reset database: ${detail}`,
  },
  help: {
    title: "Need Help?",
    description:
      "If you have any questions or issues with the app, please feel free to contact our support team.",
    answer: "We'll get back to you as soon as possible.",
  },
  about: {
    title: "About Héméa",
    license: "License",
    licenseText: "This application is distributed under the MIT License.",
    developer: "Developer",
    createdBy: "Created by Yann HALLOUARD",
    linkedIn: "Connect on LinkedIn",
    app: "About the App",
    appText:
      "Héméa helps you track and visualize your laboratory analyses results over time, making it easier to monitor your health data.",
    version: "Version",
  },
  privacy: {
    localTitle: "Local Storage Only",
    localText:
      "All your analyses and personal data are stored exclusively on your device. We do not upload or store any of your health data in the cloud.",
    readingTitle: "Document Reading",
    readingText:
      "Your PDFs and photos are read on your device and are never sent anywhere. The model that reads them ships inside the app.",
    note: "Your privacy is our priority. The application is designed to keep your health data private and secure.",
    viewPolicy: "View Privacy Policy",
    openInBrowser: "Open in Browser",
  },
  sync: {
    chooseMode: "Choose Sync Mode",
    chooseModeFile:
      "Export your data as a file to share, or import a file received from another device",
    chooseModeDevice: "Select the role for this device in the sync operation",
    export: "Export Data",
    send: "Send Data",
    exportHint: "Save your data as a file and share it via the share sheet",
    sendHint: "Share your device's data with another device",
    import: "Import Data",
    receive: "Receive Data",
    importHint:
      "Select a previously exported file to restore data (will replace current data)",
    receiveHint: "Get data from another device (will replace current data)",
    devices: "Available Devices",
    searching: "Searching for devices...",
    waitingReceiver: "Waiting for Receiver",
    waitingReceiverText:
      "This device is ready to send data. Waiting for a receiver to connect...",
    received: "Data received successfully!",
    sent: "Data sent successfully!",
    failed: "Sync failed",
    receiving: "Receiving data...",
    sending: "Sending data...",
    completeTitle: "Sync Complete",
    errorTitle: "Sync Error",
    percent: (progress) => `${progress}% complete`,
    waitingData: "Waiting for Data",
    waitingDataText:
      "Connected! Waiting for the sender to start transferring data...",
    ready: "Ready to Sync",
    readyText: "Receiver connected and ready to receive your data",
    start: "Start Sync",
    initError: (detail) => `Failed to initialize sync: ${detail}`,
    senderError: (detail) => `Failed to start as sender: ${detail}`,
    receiverError: (detail) => `Failed to start as receiver: ${detail}`,
    connectError: "Failed to connect to device",
    connectErrorDetail: (detail) => `Failed to connect: ${detail}`,
    startError: (detail) => `Failed to start sync: ${detail}`,
    stopError: (detail) => `Failed to stop sync: ${detail}`,
  },
  lab: {
    name: labName,
    category: (category) => LAB_CATEGORIES_EN[category] ?? category,
    explanation: (labKey) => LAB_EXPLANATIONS_EN[labKey],
  },
  status: (message) => message,
  warning: formatWarning,
};
