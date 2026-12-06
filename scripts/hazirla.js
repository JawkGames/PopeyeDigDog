// Android derlemesi için hazırlık (GitHub Actions çalıştırır):
//   node scripts/hazirla.js www      -> oyunu dist/ klasörüne kopyalar, Capacitor + AdMob'u içine gömer (internetsiz açılır)
//   node scripts/hazirla.js config   -> capacitor.config.json oluşturur
//   node scripts/hazirla.js android  -> yatay ekran, tam ekran, AdMob, sürüm, imza, R8 ayarlarını ekler
const fs = require("fs");
const path = require("path");

const kok = path.join(__dirname, "..");
const PAKET = "com.jawk.popeyedigdog";
const AD = "Popeye Dig Dog";
const nm = path.join(kok, "node_modules");
const adim = process.argv[2];

// AdMob uygulama kimliği oyunun config.js dosyasından okunur (tek merkez)
const cfg = fs.readFileSync(path.join(kok, "js/config.js"), "utf8");
const ADMOB_APP_ID = (cfg.match(/appId:\s*'([^']+)'/) || [])[1];
const SURUM = (cfg.match(/surum:\s*'([^']+)'/) || [])[1] || "1.0.0";
if (!ADMOB_APP_ID) { console.error("HATA: AD_CONFIG.appId bulunamadı"); process.exit(1); }

if (adim === "www") {
  const dist = path.join(kok, "dist");
  fs.rmSync(dist, { recursive: true, force: true });
  fs.mkdirSync(dist, { recursive: true });
  // Sadece oyunun çalışması için gerekenler (araçlar, notlar pakete girmez)
  for (const p of ["index.html", "css", "js", "assets"]) {
    fs.cpSync(path.join(kok, p), path.join(dist, p), { recursive: true });
  }
  const lib = path.join(dist, "lib");
  fs.mkdirSync(lib, { recursive: true });
  fs.copyFileSync(path.join(nm, "@capacitor/core/dist/capacitor.js"), path.join(lib, "capacitor.js"));
  fs.copyFileSync(path.join(nm, "@capacitor-community/admob/dist/plugin.js"), path.join(lib, "admob.js"));

  const ix = path.join(dist, "index.html");
  let h = fs.readFileSync(ix, "utf8");
  const hedef = '<script type="module" src="./js/main.js"></script>';
  if (!h.includes(hedef)) { console.error("HATA: bulunamadı " + hedef); process.exit(1); }
  h = h.replace(hedef, '<script src="lib/capacitor.js"></script>\n  <script src="lib/admob.js"></script>\n  ' + hedef);
  fs.writeFileSync(ix, h);
  console.log("dist hazır");
}

if (adim === "config") {
  fs.writeFileSync(path.join(kok, "capacitor.config.json"), JSON.stringify({
    appId: PAKET,
    appName: AD,
    webDir: "dist",
    android: { backgroundColor: "#2B1810" },
    // Gerçek tam ekran: saat / bildirim çubuğu ve gezinme çubuğu gizli, kenarlarda boşluk yok
    plugins: { SystemBars: { hidden: true, insetsHandling: "disable" } }
  }, null, 2));
  console.log("capacitor.config.json yazıldı");
}

if (adim === "android") {
  const app = path.join(kok, "android/app");

  const man = path.join(app, "src/main/AndroidManifest.xml");
  let m = fs.readFileSync(man, "utf8");
  if (!m.includes("gms.ads.APPLICATION_ID")) m = m.replace(/<application([^>]*)>/, `<application$1>\n        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="${ADMOB_APP_ID}" />`);
  if (!m.includes("permission.AD_ID")) m = m.replace("<application", '<uses-permission android:name="com.google.android.gms.permission.AD_ID" />\n    <application');
  if (!m.includes("screenOrientation")) m = m.replace("<activity", '<activity\n            android:screenOrientation="sensorLandscape"');
  // Donanım özellikleri zorunlu değil (Play Console cihaz kısıtlama uyarısı çıkmasın)
  if (!m.includes("hardware.screen.landscape")) m = m.replace("<application", '<uses-feature android:name="android.hardware.screen.landscape" android:required="false" />\n    <uses-feature android:name="android.hardware.screen.portrait" android:required="false" />\n    <uses-feature android:name="android.hardware.touchscreen" android:required="false" />\n    <application');
  fs.writeFileSync(man, m);

  // MainActivity: açılışta ve her geri dönüşte tam ekran (immersive), çentikte de boşluk yok
  const akt = path.join(app, "src/main/java", ...PAKET.split("."), "MainActivity.java");
  fs.mkdirSync(path.dirname(akt), { recursive: true });
  fs.writeFileSync(akt, `package ${PAKET};

import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle b) { super.onCreate(b); tamEkran(); }
    @Override public void onResume() { super.onResume(); tamEkran(); }
    @Override public void onWindowFocusChanged(boolean odak) { super.onWindowFocusChanged(odak); if (odak) tamEkran(); }

    private void tamEkran() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.hide(WindowInsetsCompat.Type.systemBars());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }
}
`);

  // Sürüm numarası (her derlemede artar); sürüm adı oyunun config.js sürümüyle aynı
  const gradle = path.join(app, "build.gradle");
  const no = process.env.GITHUB_RUN_NUMBER || "1";
  let g = fs.readFileSync(gradle, "utf8");
  g = g.replace(/versionCode \d+/, `versionCode ${no}`).replace(/versionName "[^"]*"/, `versionName "${SURUM}"`);
  if (process.env.KEYSTORE_PATH && !g.includes("signingConfigs")) {
    g = g.replace("    buildTypes {", `    signingConfigs {
        release {
            storeFile file(System.getenv("KEYSTORE_PATH"))
            storePassword System.getenv("KEYSTORE_PASSWORD")
            keyAlias System.getenv("KEY_ALIAS")
            keyPassword System.getenv("KEY_PASSWORD")
        }
    }
    buildTypes {`).replace("minifyEnabled false", "minifyEnabled false\n            signingConfig signingConfigs.release");
  }
  // R8 kod + kaynak küçültme (yayın sürümü)
  g = g.replace(/(release\s*\{[^}]*?)minifyEnabled false/, "$1minifyEnabled true\n            shrinkResources true");
  fs.writeFileSync(gradle, g);
  const pro = path.join(app, "proguard-rules.pro");
  const pr = fs.existsSync(pro) ? fs.readFileSync(pro, "utf8") : "";
  if (!pr.includes("com.getcapacitor")) fs.writeFileSync(pro, pr + `
# Capacitor ve eklentiler (JS köprüsü yansıma kullanır, isimler korunmalı)
-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin public class * { *; }
-keepclassmembers class * { @com.getcapacitor.PluginMethod public <methods>; }
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
-keep class com.getcapacitor.community.admob.** { *; }
-keep class com.google.android.gms.ads.** { *; }
-keep class com.google.android.ump.** { *; }
-keep class ${PAKET}.** { *; }
-dontwarn com.google.android.gms.**
`);

  // Uygulama ikonları
  const kaynak = path.join(kok, "android-res");
  if (fs.existsSync(kaynak)) fs.cpSync(kaynak, path.join(app, "src/main/res"), { recursive: true });

  console.log("Android ayarlandı. Paket:", PAKET, "sürüm:", SURUM, "(" + no + ")", "AdMob:", ADMOB_APP_ID);
}
