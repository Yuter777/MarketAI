import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'uz.yuter.bura',
  appName: 'Bura',
  webDir: 'dist',
  android: {
    backgroundColor: '#2b4f7c',
  },
  ios: {
    backgroundColor: '#2b4f7c',
    // the table is drawn under the notch / home bar; the app keeps clear of them with env(safe-area-inset-*)
    contentInset: 'never',
    // a game screen must not bounce or scroll like a web page
    scrollEnabled: false,
    allowsLinkPreview: false,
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
