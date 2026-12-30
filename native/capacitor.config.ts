import type { CapacitorConfig } from '@capacitor/cli';

// Meijo native base, built from the MIKATA flight checklist (2026-12-27).
// Values aligned with the device-proven Sophia config by the native audit
// (audit_native_vs_sophia.py); appId/appName/background are Meijo's own.
const config: CapacitorConfig = {
  appId: 'com.meijo.mikata',
  appName: '名城生のミカタ',
  webDir: 'www',
  // WebView background = the splash art's red (#A4151F, sampled from
  // the 2026-12-29 splash illustration); without this the default
  // background flashes between the launch illustration and first web paint.
  backgroundColor: '#A4151F',
  plugins: {
    // Splash hold: keep the native launch illustration up until the web
    // splash releases it (SplashScreen.hide in the web layer).
    // launchShowDuration must NOT be set to 0 — 0 disables the plugin hold
    // entirely (Kwansei master43 accident). Omit the key (default 500).
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#A4151F',
      showSpinner: false,
    },
    // Native sign-in: the plugin only fetches the provider credential
    // natively; the app finishes sign-in with the Firebase JS SDK
    // (signInWithCredential) so web and native share one auth state.
    FirebaseAuthentication: {
      skipNativeAuth: true,
      providers: ['google.com', 'apple.com'],
    },
    // CapacitorHttp global patch INTENTIONALLY NOT ENABLED: enabling it
    // turns on a global fetch/XHR patch that broke Firebase Auth
    // signInWithCredential (Komazawa build 11). Do not re-add this block.
  },
};

export default config;
