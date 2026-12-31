// Jest setup for React Native testing

// Setup React Native Gesture Handler for testing
require('react-native-gesture-handler/jestSetup');

jest.mock('react-native-worklets', () =>
  require('react-native-worklets/lib/module/mock')
);

// Mock react-native-reanimated
jest.mock('react-native-reanimated', () => {
  const Reanimated = require('react-native-reanimated/mock');
  
  // The mock for `call` immediately calls the callback which is incorrect
  // So we override it with a no-op
  Reanimated.default.call = () => {};
  
  return Reanimated;
});

// Mock @expo/vector-icons
jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
  MaterialIcons: 'MaterialIcons',
  FontAwesome: 'FontAwesome',
  AntDesign: 'AntDesign',
}));

// Mock expo modules
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: 'LinearGradient',
}));

jest.mock('expo-sqlite', () => ({
  openDatabase: jest.fn(() => ({
    transaction: jest.fn(),
    readTransaction: jest.fn(),
  })),
}));

jest.mock('expo-file-system', () => ({
  documentDirectory: 'file://test/',
  downloadAsync: jest.fn(),
  getInfoAsync: jest.fn(),
  makeDirectoryAsync: jest.fn(),
  writeAsStringAsync: jest.fn(),
  copyAsync: jest.fn(),
  deleteAsync: jest.fn(),
  readDirectoryAsync: jest.fn(),
}));

// Un même routeur pour tous les écrans : `router.push` se vérifie dans les tests.
jest.mock('expo-router', () => {
  const React = require('react');
  const router = {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    dismissTo: jest.fn(),
  };
  const Stack = ({ children }) => children ?? null;
  Stack.Screen = jest.fn(() => null);
  const Tabs = ({ children }) => children ?? null;
  Tabs.Screen = jest.fn(() => null);
  return {
    router,
    useRouter: () => router,
    useSegments: jest.fn(() => []),
    useLocalSearchParams: jest.fn(() => ({})),
    useFocusEffect: (effect) => React.useEffect(effect, [effect]),
    Stack,
    Tabs,
    Link: ({ children }) => children,
  };
});

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItem: jest.fn(async () => null), setItem: jest.fn(async () => {}) },
}));

jest.mock('@expo/ui/community/bottom-sheet', () => {
  const React = require('react');
  return {
    BottomSheetModal: React.forwardRef(({ children }, ref) => {
      React.useImperativeHandle(ref, () => ({ present: jest.fn(), dismiss: jest.fn() }));
      return children;
    }),
    BottomSheetView: ({ children }) => children,
    BottomSheetModalProvider: ({ children }) => children,
  };
});

// Mock react-native-safe-area-context
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: 'SafeAreaProvider',
  SafeAreaView: 'SafeAreaView',
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Mock expo-blur
jest.mock('expo-blur', () => ({
  BlurView: 'BlurView',
}));

// Mock expo-secure-store more thoroughly
jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

// Mock expo-image-picker
jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  MediaTypeOptions: {
    All: 'All',
    Videos: 'Videos',
    Images: 'Images',
  },
  ImagePickerResult: {
    Canceled: 'canceled',
  },
}));

// Mock expo-document-picker
jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(),
  DocumentPickerOptions: {
    type: 'application/pdf',
  },
}));

jest.mock('expo-sharing', () => ({
  shareAsync: jest.fn(),
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  dismissReader: jest.fn(),
  SharingOptions: {},
}));

// Note: StyleSheet.flatten mock is handled individually in test files that need it
// to avoid conflicts with react-native-reanimated mock

// Mock @react-native-community/datetimepicker
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');

// Mock react-native-svg
jest.mock('react-native-svg', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: (props) => React.createElement('View', { ...props, testID: 'svg' }),
    Svg: React.forwardRef((props, ref) => React.createElement('View', { ...props, ref, testID: 'svg' })),
    Circle: (props) => React.createElement('View', { ...props, testID: 'circle' }),
    Path: (props) => React.createElement('View', { ...props, testID: 'path' }),
    Defs: (props) => React.createElement('View', { ...props, testID: 'defs' }),
    LinearGradient: (props) => React.createElement('View', { ...props, testID: 'linear-gradient' }),
    Stop: (props) => React.createElement('View', { ...props, testID: 'stop' }),
    G: (props) => React.createElement('View', { ...props, testID: 'g' }),
    Text: (props) => React.createElement('Text', props),
    TSpan: (props) => React.createElement('Text', props),
    TextPath: (props) => React.createElement('Text', props),
    Polygon: (props) => React.createElement('View', { ...props, testID: 'polygon' }),
    Polyline: (props) => React.createElement('View', { ...props, testID: 'polyline' }),
    Line: (props) => React.createElement('View', { ...props, testID: 'line' }),
    Rect: (props) => React.createElement('View', { ...props, testID: 'rect' }),
    Use: (props) => React.createElement('View', { ...props, testID: 'use' }),
    Image: (props) => React.createElement('Image', props),
    Symbol: (props) => React.createElement('View', { ...props, testID: 'symbol' }),
    Marker: (props) => React.createElement('View', { ...props, testID: 'marker' }),
    ClipPath: (props) => React.createElement('View', { ...props, testID: 'clip-path' }),
    Pattern: (props) => React.createElement('View', { ...props, testID: 'pattern' }),
    Mask: (props) => React.createElement('View', { ...props, testID: 'mask' }),
  };
});

// Configure React Native Testing Library
// Note: Starting from v13, built-in Jest matchers are automatically included
// when you import from @testing-library/react-native

// Additional React Native mocks for better testing
jest.mock('react-native/Libraries/EventEmitter/NativeEventEmitter');

jest.mock('react-native/Libraries/Components/Keyboard/Keyboard', () => ({
  __esModule: true,
  default: {
  addListener: jest.fn().mockReturnValue({ remove: jest.fn() }),
  removeListener: jest.fn(),
  removeAllListeners: jest.fn(),
  dismiss: jest.fn(),
  scheduleLayoutAnimation: jest.fn(),
  isVisible: jest.fn().mockReturnValue(false),
  metrics: jest.fn().mockReturnValue(undefined),
  },
}));

// Only mock modules that are actually used in the project
global.jest = jest; 