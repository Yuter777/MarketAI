import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'uz.yuter.bura',
  appName: 'Bura',
  webDir: 'dist',
  android: {
    backgroundColor: '#2b4f7c',
  },
  plugins: {
    SystemBars: {
      // light status-bar icons on the dark teal table; insets are passed to CSS (env / --safe-area-inset-*)
      style: 'DARK',
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
    },
  },
};

export default config;
