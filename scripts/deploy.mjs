// Publica dist/ no branch gh-pages (GitHub Pages). Uso: npm run deploy
import { execSync } from 'node:child_process'
import { writeFileSync, rmSync } from 'node:fs'

const run = (cmd, cwd = '.') => execSync(cmd, { cwd, stdio: 'inherit' })
const remote = execSync('git remote get-url origin').toString().trim()

run('npm run build')
writeFileSync('dist/.nojekyll', '')
rmSync('dist/.git', { recursive: true, force: true })
run('git init -q -b gh-pages', 'dist')
run('git add -A', 'dist')
run(`git commit -q -m "Publicar ${new Date().toISOString()}"`, 'dist')
run(`git push -f -q ${remote} gh-pages`, 'dist')
rmSync('dist/.git', { recursive: true, force: true })
console.log('\nPublicado. Em ~1 min: https://lvzaction.github.io/shotflow/')
