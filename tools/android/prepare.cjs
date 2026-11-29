// Regenerate the disposable Android project from the pinned Bubblewrap template.
const { TwaGenerator, TwaManifest, ConsoleLog } = require('@bubblewrap/core');
const fs = require('node:fs/promises');
const path = require('node:path');

async function main() {
  const root = path.resolve(__dirname, '../..');
  const project = path.join(root, '.android-local/project');
  const data = JSON.parse(await fs.readFile(path.join(__dirname, 'twa-preview.json'), 'utf8'));
  const manifest = new TwaManifest(data);
  const error = manifest.validate();
  if (error) throw new Error(error);
  await fs.mkdir(project, { recursive: true });
  await new TwaGenerator().createTwaProject(project, manifest, new ConsoleLog('earthling'));
  await manifest.saveToFile(path.join(project, 'twa-manifest.json'));
  // Maven Central replaces the retired JCenter repository in the upstream template.
  const gradleFile = path.join(project, 'build.gradle');
  const gradle = await fs.readFile(gradleFile, 'utf8');
  await fs.writeFile(gradleFile, gradle.replaceAll('jcenter()', 'mavenCentral()'));
  console.log(`Prepared ${data.packageId} ${data.appVersion} in ${project}`);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
