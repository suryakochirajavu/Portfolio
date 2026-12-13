// Both the private editor and the studio mirror read from this Git destination.
const publishing = Object.freeze({
  repository: 'suryakochirajavu/Portfolio',
  branch: 'gh-pages',
  directory: 'theapeads'
});

function repositoryPath(filename) {
  return [publishing.directory, filename].filter(Boolean).join('/');
}

function rawAsset(filename, revision = publishing.branch) {
  const path = repositoryPath(filename).split('/').map(encodeURIComponent).join('/');
  return `https://raw.githubusercontent.com/${publishing.repository}/${encodeURIComponent(revision)}/${path}`;
}
