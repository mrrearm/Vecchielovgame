import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const androidDir = path.resolve(rootDir, 'android');

function patchStringsXml() {
  const stringsPath = path.resolve(
    androidDir,
    'app/src/main/res/values/strings.xml'
  );
  if (!fs.existsSync(stringsPath)) {
    throw new Error(`strings.xml not found at ${stringsPath}`);
  }
  let xml = fs.readFileSync(stringsPath, 'utf8');
  // Escape any unescaped apostrophes inside <string> values so aapt2 never fails on "L'Ov"
  xml = xml.replace(
    /(<string\b[^>]*>)([\s\S]*?)(<\/string>)/g,
    (_, open, content, close) => {
      const escaped = content.replace(/(?<!\\)'/g, "\\'");
      return `${open}${escaped}${close}`;
    }
  );
  fs.writeFileSync(stringsPath, xml, 'utf8');
  console.log('Patched strings.xml (escaped apostrophes for aapt2).');
}

function patchManifest() {
  const manifestPath = path.resolve(
    androidDir,
    'app/src/main/AndroidManifest.xml'
  );
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`AndroidManifest.xml not found at ${manifestPath}`);
  }
  let xml = fs.readFileSync(manifestPath, 'utf8');
  if (!xml.includes('android:screenOrientation=')) {
    xml = xml.replace(
      'android:name=".MainActivity"',
      'android:name=".MainActivity"\n            android:screenOrientation="portrait"'
    );
  }
  fs.writeFileSync(manifestPath, xml, 'utf8');
  console.log('Patched AndroidManifest.xml (portrait orientation locked).');
}

function patchMainActivity() {
  const mainActivityPath = path.resolve(
    androidDir,
    'app/src/main/java/com/rayd/lavecchiaelov/MainActivity.java'
  );
  if (!fs.existsSync(mainActivityPath)) {
    throw new Error(`MainActivity.java not found at ${mainActivityPath}`);
  }

  // Ensures the WebView ALWAYS stays below the Android status bar (clock, battery, notch)
  // and above the bottom navigation bar across Android 10 through Android 15+ edge-to-edge.
  const javaSource = `package com.rayd.lavecchiaelov;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        window.setStatusBarColor(Color.parseColor("#1F1A16"));
        window.setNavigationBarColor(Color.parseColor("#16120F"));

        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller != null) {
            // Keep white clock & battery icons legible on our dark timber status bar
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(false);
        }

        View content = findViewById(android.R.id.content);
        if (content != null) {
            content.setBackgroundColor(Color.parseColor("#1F1A16"));
            ViewCompat.setOnApplyWindowInsetsListener(content, (view, windowInsets) -> {
                Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                );
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(content);
        }
    }
}
`;

  fs.writeFileSync(mainActivityPath, javaSource, 'utf8');
  console.log('Patched MainActivity.java (status bar & display cutout insets applied).');
}

patchStringsXml();
patchManifest();
patchMainActivity();
