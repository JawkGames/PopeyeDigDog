// Uygulama mı (Capacitor / Android) yoksa tarayıcı mı? Tek merkezden tespit.
// Uygulamada <body> 'native-app' sınıfı alır; CSS bununla tarayıcıya özel şeyleri (tam ekran butonu vb.) gizler.

export const platform = {
  isNativeApp() {
    const cap = window.Capacitor;
    return Boolean(cap && (typeof cap.isNativePlatform === 'function' ? cap.isNativePlatform() : cap.isNative));
  },
  applyBodyClass() {
    document.body.classList.toggle('native-app', this.isNativeApp());
    document.body.classList.toggle('web-browser', !this.isNativeApp());
  },
};
