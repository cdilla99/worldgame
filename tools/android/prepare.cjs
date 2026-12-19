// Regenerate the disposable Android project from the pinned Bubblewrap template.
const { TwaGenerator, TwaManifest, ConsoleLog } = require('@bubblewrap/core');
const fs = require('node:fs/promises');
const path = require('node:path');

async function main() {
  const root = path.resolve(__dirname, '../..');
  const production = process.argv.includes('--production');
  const project = path.join(root, production ? '.android-local/production-project' : '.android-local/project');
  const data = JSON.parse(await fs.readFile(path.join(__dirname, production ? 'twa-production.json' : 'twa-preview.json'), 'utf8'));
  const manifest = new TwaManifest(data);
  const error = manifest.validate();
  if (error) throw new Error(error);
  await fs.mkdir(project, { recursive: true });
  await new TwaGenerator().createTwaProject(project, manifest, new ConsoleLog('earthling'));
  // Browser Helper toggles this component during every launch, even when the
  // site-settings shortcut is off. Bubblewrap omits it in that configuration;
  // Android then throws "Component class ... does not exist" before opening Chrome.
  // Declare it disabled so the shortcut stays off and the component can be toggled.
  const androidManifestFile = path.join(project, 'app/src/main/AndroidManifest.xml');
  const androidManifest = await fs.readFile(androidManifestFile, 'utf8');
  const manageDataActivity = 'com.google.androidbrowserhelper.trusted.ManageDataLauncherActivity';
  if (!androidManifest.includes(`<activity android:name="${manageDataActivity}"`)) {
    if (!androidManifest.includes('</application>')) throw new Error('Missing Android application element');
    await fs.writeFile(androidManifestFile, androidManifest.replace('</application>',
      `    <activity android:name="${manageDataActivity}" android:enabled="false" android:exported="false" android:excludeFromRecents="true" />\n    </application>`));
  }
  await manifest.saveToFile(path.join(project, 'twa-manifest.json'));
  // Maven Central replaces the retired JCenter repository in the upstream template.
  const gradleFile = path.join(project, 'build.gradle');
  const gradle = await fs.readFile(gradleFile, 'utf8');
  await fs.writeFile(gradleFile, gradle.replaceAll('jcenter()', 'mavenCentral()'));
  console.log(`Prepared ${data.packageId} ${data.appVersion} in ${project}`);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
