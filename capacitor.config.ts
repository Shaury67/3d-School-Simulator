import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.shaury.schoolsimulator3d',
  appName: 'School Simulator 3D',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    backgroundColor: '#10172d',
    allowMixedContent: false,
  },
};

export default config;
