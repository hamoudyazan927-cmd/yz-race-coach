import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'app.yzracecoach', appName: 'Race Coach', webDir: 'dist',
  ios: { contentInset: 'never', scheme: 'RaceCoach', backgroundColor: '#EEF1F4' },
  plugins: { SplashScreen: { launchShowDuration: 500, backgroundColor: '#C2371D', showSpinner: false } },
};
export default config;
