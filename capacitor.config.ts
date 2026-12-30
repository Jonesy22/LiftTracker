import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lifttracker.app',
  appName: 'LiftTracker',
  webDir: 'dist',
  backgroundColor: '#0A0B0D',
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#0A0B0D',
    preferredContentMode: 'mobile',
    scheme: 'LiftTracker',
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0A0B0D',
    },
  },
};

export default config;
