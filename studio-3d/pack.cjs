const fs = require('fs')
const path = require('path')

const dir = __dirname
const root = path.resolve(dir, '..')
const read = p => fs.readFileSync(p, 'utf8')
const fromRoot = (...parts) => path.join(root, ...parts)
const fromHere = (...parts) => path.join(dir, ...parts)

const { soundLibrary } = require(fromRoot('wwwroot', 'audio', 'sound-library.js'))
const presets = {
 A: ['標準', 0, 'kick', 'snare', 'hat'],
 B: ['低沉', -3, 'deep-kick', 'low-snare', 'loose-hat'],
 C: ['明亮', 2, 'punch-kick', 'bright-snare', 'tight-hat'],
 D: ['短促', 1, 'kick', 'short-snare', 'tight-hat'],
 E: ['鬆弛', -2, 'kick', 'low-snare', 'loose-hat'],
 F: ['重擊', -1, 'punch-kick', 'snare', 'hat'],
 G: ['厚實', -4, 'deep-kick', 'bright-snare', 'hat'],
 H: ['高調', 4, 'kick', 'snare', 'tight-hat'],
}
const sounds = {}, titles = {}
for (const [bank, [title, semitones, ...pads]] of Object.entries(presets)) {
 titles[bank] = title
 pads.push('low-perc', 'high-perc', 'openHat', 'perc', 'deep-kick', 'punch-kick', 'low-snare', 'bright-snare', 'short-snare', 'loose-hat', 'tight-hat', 'click', 'accent-click')
 if (pads.length !== 16) throw Error(`Bank ${bank} 需要 16 個音色`)
 pads.forEach((id, i) => {
  const { synth, rate = 1 } = soundLibrary[id]
  sounds[bank + (i + 1)] = { synth, rate: rate * 2 ** (semitones / 12) }
 })
}

const audioSource = read(fromRoot('wwwroot', 'audio', 'sound-bank.js'))
 .replaceAll('\r\n', '\n')
 .replace('import { soundLibrary } from "./sound-library.js";', () => `const soundLibrary=${JSON.stringify(sounds)}`)
 .replace('export async function loadSoundBank', 'async function loadSoundBank')

const { midiSetupLesson, tutorialLessons } = require(fromRoot('wwwroot', 'course-plan.js'))
const midi = midiSetupLesson.steps.map(({ targets, press, pressEn }) => {
 if (!/^(Hold SHIFT and tap|Turn|Press) /.test(pressEn)) throw Error(`未支援的教學手勢：${press}`)
 return { targets, press, gesture: pressEn.startsWith('Turn ') ? 2 : 1 }
})
const intro = tutorialLessons.find(t => t.id === 'tutorial-01')
const steps = intro.steps.map(({ targets, press }) => ({
 targets, press: press.split('，聽')[0], gesture: targets[0] === 'main-volume' ? 2 : 1,
}))
const lesson = [{ id: intro.id, title: intro.title, steps }, { id: midiSetupLesson.id, title: midiSetupLesson.title, steps: midi }]

const svg = read(fromRoot('docs', 'media', 'diagrams', 'mpc-sample-top.svg'))
 .replace(/<svg[^>]*>/, '$&<rect width="720" height="876" fill="#eeeae1"/>')
 .replace(/<g id="fader-thumb">[\s\S]*?<\/g>/, '')
 .replace(/(<g id="display"[^>]*>\s*<rect[^>]*\/>)[\s\S]*?<g id="meters">/, '$1</g><g id="meters">')
 .replace('width="720" height="876"', 'width="2880" height="3504"')

const threeDir = [fromHere('node_modules', 'three'), fromRoot('node_modules', 'three')].find(p => fs.existsSync(p))
if (!threeDir) throw Error('找不到 three 套件，請先執行 npm --prefix studio-3d ci')
const threeMin = path.join(threeDir, 'build', 'three.min.js')
const threeLicense = path.join(threeDir, 'LICENSE')

const source = read(fromHere('view.html'))
 .replace('/*engine*/', () => read(threeMin))
 .replace('/*audio*/', () => audioSource)
 .replace('BANK_TITLES', JSON.stringify(titles))
 .replace('LESSON_DATA', () => JSON.stringify(lesson).replaceAll('<', '\\u003c'))
 .replace('PANEL_DATA', Buffer.from(svg).toString('base64'))
 .replace('MODEL_DATA', fs.readFileSync(fromHere('mpc.wasm')).toString('base64'))

const licenses = [fromHere('LICENSE'), fromHere('THIRD-PARTY-NOTICES.md'), threeLicense].map(read).join('\n')
const output = fromRoot('wwwroot', 'public', 'mpc-studio.html')
fs.writeFileSync(output, source + `\n<!--\n${licenses.replaceAll('--', '–')}\n-->`)
console.log(`Built ${path.relative(root, output)}`)
