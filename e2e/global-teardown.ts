import { execFileSync } from 'node:child_process'

/** Removes any e2e MongoDB container left behind (e.g. if the server was killed hard). */
export default function globalTeardown() {
  const ids = execFileSync(
    'docker',
    ['ps', '-q', '--filter', 'label=joshua-gift-draw-e2e'],
    { encoding: 'utf8' },
  )
    .split('\n')
    .filter(Boolean)
  if (ids.length) {
    execFileSync('docker', ['rm', '-f', ...ids], { stdio: 'ignore' })
  }
}
