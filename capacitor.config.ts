import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.rytmo.app',
  appName: 'RYTMO',
  webDir: 'dist',
  backgroundColor: '#0b0c10',
  server: {
    androidScheme: 'https',
  },
};

export default config;
