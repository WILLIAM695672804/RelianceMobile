import { execFileSync } from 'node:child_process';

const { signerRelease } = require('./withReleaseSigning');

/** build.gradle du modèle Expo installé : le test échoue si une mise à jour en change la forme. */
const modele = execFileSync('tar', [
  '-xzOf',
  require.resolve('expo/template.tgz'),
  'package/android/app/build.gradle',
]).toString();

const blocBuildTypes = (gradle: string) => gradle.slice(gradle.indexOf('buildTypes {'));

describe('signerRelease', () => {
  it('signe la variante release avec la clé privée et laisse la variante debug inchangée', () => {
    const resultat = blocBuildTypes(signerRelease(modele));
    const [debug, release] = resultat.split(/\n {8}release \{/);

    expect(debug).toContain('signingConfig signingConfigs.debug');
    expect(release).toContain('signingConfig signingConfigs.release');
    expect(release).not.toContain('signingConfigs.debug');
  });

  it('est idempotent', () => {
    const une = signerRelease(modele);
    expect(signerRelease(une)).toBe(une);
  });

  it('échoue explicitement si le modèle Gradle n’est pas reconnu', () => {
    expect(() => signerRelease('android {}')).toThrow(/build\.gradle/);
  });
});
