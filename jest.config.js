/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: '@react-native/jest-preset',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleDirectories: [
    'node_modules',
    'src'
  ],
  testMatch: ['**/__tests__/**/*.spec.{ts,tsx}'],
  moduleFileExtensions: [
    'ts',
    'tsx',
    'js',
    'jsx',
    'json',
    'node'
  ],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|react-native-.*|@testing-library|expo-.*|@expo|@react-navigation|uuid)/)',
  ],
  moduleNameMapper: {
    '^.+\\.(css|less|scss)$': 'identity-obj-proxy',
    '^src/infrastructure/database/DatabaseInitializer$': '<rootDir>/src/infrastructure/database/__mocks__/DatabaseInitializer.ts',
    '^expo-file-system/legacy$': 'expo-file-system',
    // Reanimated 4.7 appelle du code natif au chargement : sa version web s'en passe.
    '^\\./initializers$': '<rootDir>/node_modules/react-native-reanimated/src/initializers.ts',
    '^react-native-zeroconf$': '<rootDir>/__mocks__/react-native-zeroconf.ts',
    '^react-native-tcp-socket$': '<rootDir>/__mocks__/react-native-tcp-socket.ts',
    '^expo-glass-effect$': '<rootDir>/__mocks__/expo-glass-effect.ts'
  }
}; 