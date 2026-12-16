// Le verrouillage en portrait ("orientation": "portrait") fait déduire à Android
// que l'écran portrait est obligatoire, ce qui bloque l'appli sur certains appareils.
// On le déclare explicitement comme facultatif : le jeu reste en portrait,
// mais peut s'installer partout.
const { withAndroidManifest } = require('expo/config-plugins');

const FEATURE = 'android.hardware.screen.portrait';

module.exports = function withOptionalPortraitScreen(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    const features = (manifest['uses-feature'] || []).filter(
      (f) => f.$['android:name'] !== FEATURE
    );
    features.push({ $: { 'android:name': FEATURE, 'android:required': 'false' } });
    manifest['uses-feature'] = features;
    return config;
  });
};
