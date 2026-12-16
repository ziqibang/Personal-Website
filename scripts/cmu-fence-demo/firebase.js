// Stands in for firebase/app and firebase/database, so CMU Fence can run on a static site.
// It has only the functions the app uses. Nothing here touches the network: data is saved in
// the visitor's browser, and open tabs keep each other up to date with a BroadcastChannel.
const STORAGE_KEY = 'cmu-fence-demo'
const channel = 'BroadcastChannel' in window ? new BroadcastChannel(STORAGE_KEY) : null

// The whole database. Never changed in place: each write makes new objects along its path, so
// a listener's data has changed exactly when it is no longer the same object.
let data = readSaved()
let unsaved = false
let saveTimer = null
const listeners = new Set()
const joined = new Map() // the users this tab has added, by path

// ---------- The database tree ----------
const split = (path) => path.split('/').filter(Boolean)
const read = (tree, keys) =>
  keys.reduce((node, key) => (node && typeof node === 'object' && Object.hasOwn(node, key) ? node[key] : undefined), tree)
// Like Firebase, an empty object is the same as nothing
const isEmpty = (value) => value == null || (typeof value === 'object' && Object.keys(value).length === 0)

function write(tree, [key, ...rest], value) {
  if (key === undefined) return isEmpty(value) ? undefined : value
  const copy = tree && typeof tree === 'object' ? { ...tree } : {}
  const child = write(read(copy, [key]), rest, value)
  if (child === undefined) delete copy[key]
  else copy[key] = child
  return isEmpty(copy) ? undefined : copy
}

function update(next) {
  const before = data
  data = next
  for (const { keys, callback } of listeners) {
    if (read(before, keys) !== read(data, keys)) callback(snapshot(keys))
  }
}

const snapshot = (keys) => {
  const value = read(data, keys)
  return { exists: () => value !== undefined, val: () => value ?? null }
}

// ---------- Saving ----------
function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || undefined
  } catch {
    return undefined // storage blocked or corrupt
  }
}
function save() {
  clearTimeout(saveTimer)
  saveTimer = null
  if (!unsaved) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    unsaved = false
  } catch { /* lasts until the page is closed */ }
}
function saveSoon() {
  unsaved = true
  saveTimer ??= setTimeout(save, 400)
}

// ---------- Other tabs ----------
channel?.addEventListener('message', ({ data: message }) => {
  if (message.type === 'set') update(write(data, message.keys, message.value))
  if (message.type === 'all') update(message.data)
  // A new tab starts from what is saved, so send it anything that isn't yet
  if (message.type === 'hello' && unsaved) channel.postMessage({ type: 'all', data })
})
channel?.postMessage({ type: 'hello' })

// The app never removes people who leave. Here that would fill the board with the visitor's
// own old names, so a tab takes its names with it when it closes.
window.addEventListener('pagehide', () => {
  for (const keys of joined.values()) change(keys, null)
  joined.clear()
  save()
})
window.addEventListener('pageshow', (event) => {
  if (event.persisted && !unsaved) update(readSaved())
})

// ---------- For the demo ----------
export function change(path, value) {
  const keys = Array.isArray(path) ? path : split(path)
  if (JSON.stringify(read(data, keys)) === JSON.stringify(isEmpty(value) ? undefined : value)) return
  update(write(data, keys, value))
  saveSoon()
  channel?.postMessage({ type: 'set', keys, value })
}
export const peek = (path) => read(data, split(path))
export function replaceAll(next) {
  update(next)
  unsaved = true
  save()
  channel?.postMessage({ type: 'all', data })
}

// ---------- firebase/app and firebase/database ----------
export const initializeApp = () => ({})
export const getDatabase = () => ({})
export const ref = (db, path) => split(path)
export const get = async (keys) => snapshot(keys)
export async function set(keys, value) {
  if (keys[2] === 'users' && keys[3]) joined.set(keys.slice(0, 4).join('/'), keys.slice(0, 4))
  change(keys, value)
}
export function onValue(keys, callback) {
  const listener = { keys, callback }
  listeners.add(listener)
  queueMicrotask(() => { if (listeners.has(listener)) callback(snapshot(keys)) })
  return () => listeners.delete(listener)
}
