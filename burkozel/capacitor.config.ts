import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'uz.yuter.burkozel',
  appName: 'Burkozyol',
  webDir: 'dist',
  android: {
    backgroundColor: '#0b3a3d',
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
