import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Native mobile shell (Google Play / App Store).
 * Loads the live website, so anything published here shows up in the app
 * instantly — no new store submission needed for content/UI changes.
 */
const config: CapacitorConfig = {
  appId: 'com.friendscar.app',
  appName: 'Friends Car',
  webDir: 'dist',
  server: {
    url: 'https://friendscarselfdrivecar.com',
    cleartext: false,
    androidScheme: 'https',
  },
  ios: {
    contentInset: 'always',
    limitsNavigationsToAppBoundDomains: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
