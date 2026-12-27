const { withAppBuildGradle } = require('expo/config-plugins');

const MARQUEUR = '// Reliance : signature privée';

// Les secrets restent hors du dépôt : Gradle lit leur emplacement à la compilation.
// L'absence du fichier interrompt la compilation release, sans repli sur la clé de débogage.
const CHARGEMENT = `${MARQUEUR}
def relianceSignatureFile = new File(System.getenv('RELIANCE_SIGNATURE') ?: "\${System.getProperty('user.home')}/.reliance-signature/signature.properties")
def relianceSignature = new Properties()
if (relianceSignatureFile.exists()) {
    relianceSignatureFile.withInputStream { relianceSignature.load(it) }
}
gradle.taskGraph.whenReady { graph ->
    if (!relianceSignatureFile.exists() && graph.allTasks.any { it.project == project && it.name ==~ /(package|sign)Release.*/ }) {
        throw new GradleException("Clé de signature introuvable : \${relianceSignatureFile}")
    }
}

`;

const CONFIGURATION = `    signingConfigs {
        release {
            if (relianceSignatureFile.exists()) {
                storeFile new File(relianceSignatureFile.parentFile, relianceSignature['storeFile'])
                storePassword relianceSignature['storePassword']
                keyAlias relianceSignature['keyAlias']
                keyPassword relianceSignature['keyPassword']
            }
        }
`;

function remplacer(gradle, motif, remplacement) {
  if (!motif.test(gradle)) {
    throw new Error(`withReleaseSigning : android/app/build.gradle non reconnu (${motif}).`);
  }
  return gradle.replace(motif, remplacement);
}

/** Signe la variante release avec la clé privée décrite par signature.properties. */
function signerRelease(gradle) {
  if (gradle.includes(MARQUEUR)) return gradle;
  let resultat = remplacer(gradle, /^android \{\n/m, (bloc) => CHARGEMENT + bloc);
  resultat = remplacer(resultat, /^ {4}signingConfigs \{\n/m, () => CONFIGURATION);
  return remplacer(
    resultat,
    /(buildTypes \{[\s\S]*?\n {8}release \{[\s\S]*?signingConfig signingConfigs\.)debug/,
    (_, debut) => `${debut}release`,
  );
}

module.exports = (config) =>
  withAppBuildGradle(config, (mod) => {
    mod.modResults.contents = signerRelease(mod.modResults.contents);
    return mod;
  });
module.exports.signerRelease = signerRelease;
