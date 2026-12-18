// Stands in for the OurHouse Django server so the app can run on a static site.
//
// The pages themselves are OurHouse's own templates, CSS and JS, unmodified (they are in
// data.js and static/). This file does only what the server did: fill in the {% tags %} and
// answer the pages' requests, following ourhouse/views.py and ourhouse/forms.py.
// All data is made up, and changes are saved only in the visitor's browser.
//
// Passwords typed into the login and register pages are never saved, logged or sent anywhere.
// Registering keeps only the username.
(function () {
  const { templates, seed } = window.OURHOUSE_DATA
  // The sample household, and the account made by registering, each have their own saved state
  const STATE_KEYS = { sample: 'ourhouse-demo', own: 'ourhouse-demo-own' }
  const ACCOUNT_KEY = 'ourhouse-demo-account'
  // Signed in or not, for this browser tab only, like a session cookie that ends with the tab
  const SIGNED_IN_KEY = 'ourhouse-demo-signed-in'
  const BASE = new URL('.', location.href)
  // The small preview on the portfolio page names its iframe this
  const isPreview = window.name === 'ourhouse-preview'
  // The last page shown, so a refresh comes back to it. The preview and the full demo each keep their own.
  // (The page around the app reads this too: see OurHousePreview.jsx and index.html.)
  const PAGE_KEY = 'ourhouse-demo-page:' + (isPreview ? 'preview' : 'full')

  // The page around the app shows it in two stacked frames (see frames.js): the next page loads out of
  // sight and replaces this one only once it is fully drawn, so moving between pages never flashes.
  // So while this page is the one showing, it asks for the next page instead of leaving.
  const host = (() => { try { return window.frameElement && window.frameElement.ourhouseHost } catch { return null } })()
  const showing = () => !!host && host.isFront(window)
  function leaveFor(url) {
    const target = new URL(url, location.href)
    if (showing() && route(target.href)) host.go(target.href)
    else location.href = target.href
  }
  // While this page's iframe is hidden (the preview offscreen or paused, or a page kept for later by
  // frames.js), hold back its animation frames. Browsers keep running them in a hidden
  // iframe of the same site, so the animations and WebGL scenes would go on drawing out of sight.
  // The page's clock also skips the time it was hidden, so an animation still under way (like the
  // landing page's lanyard, just after a drag) carries on where it was instead of jumping.
  let wake = () => {}
  if (window.frameElement) {
    const frame = window.frameElement
    const realRequest = window.requestAnimationFrame.bind(window)
    const realCancel = window.cancelAnimationFrame.bind(window)
    const realNow = performance.now.bind(performance)
    let hiddenTime = 0 // in all
    let hiddenSince = null
    performance.now = () => (hiddenSince ?? realNow()) - hiddenTime
    const held = new Map() // id -> callback, ids below 0 so they never match the browser's own
    let heldId = 0
    let watching = 0
    const hidden = () => { const style = getComputedStyle(frame); return style.display === 'none' || style.visibility === 'hidden' }
    window.requestAnimationFrame = (callback) => {
      if (!hidden()) return realRequest((time) => callback(time - hiddenTime))
      hiddenSince ??= realNow()
      held.set(--heldId, callback)
      // Check every so often, cheaply, for it to show again
      watching ||= setInterval(wake, 100)
      return heldId
    }
    // Shown again: run what was held back (frames.js calls this as soon as it shows a kept page)
    wake = () => {
      if (hidden()) return
      clearInterval(watching)
      watching = 0
      if (hiddenSince !== null) hiddenTime += realNow() - hiddenSince
      hiddenSince = null
      const callbacks = [...held.values()]
      held.clear()
      for (const callback of callbacks) realRequest((time) => callback(time - hiddenTime))
    }
    window.cancelAnimationFrame = (id) => (id < 0 ? held.delete(id) : realCancel(id))
  }

  // frames.js waits for the app's WebGL backgrounds to draw. They can't be read back, so note their first draw here.
  const drawnCanvases = new WeakSet()
  for (const Context of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!Context) continue
    for (const method of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
      const draw = Context.prototype[method]
      if (!draw) continue
      Context.prototype[method] = function (...args) {
        drawnCanvases.add(this.canvas)
        return draw.apply(this, args)
      }
    }
  }

  // ---------- Dates (same rules as get_timespan in views.py) ----------
  const addDays = (date, n) => { const d = new Date(date); d.setDate(d.getDate() + n); return d }
  const lastSunday = (date) => { const d = addDays(date, -date.getDay()); d.setHours(0, 0, 0, 0); return d }
  const thisSaturday = (date) => { const d = addDays(date, 6 - date.getDay()); d.setHours(23, 59, 59, 0); return d }
  const toDate = (iso) => (iso ? new Date(iso) : null)
  const pad = (n) => String(n).padStart(2, '0')

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  const AP_MONTHS = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.']
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const FORMATS = {
    j: (d) => d.getDate(),
    d: (d) => pad(d.getDate()),
    D: (d) => DAYS[d.getDay()],
    m: (d) => pad(d.getMonth() + 1),
    M: (d) => MONTHS[d.getMonth()].slice(0, 3),
    N: (d) => AP_MONTHS[d.getMonth()],
    Y: (d) => d.getFullYear(),
    H: (d) => pad(d.getHours()),
    i: (d) => pad(d.getMinutes()),
    P: (d) => {
      const h = d.getHours(), m = d.getMinutes()
      if (m === 0 && h === 0) return 'midnight'
      if (m === 0 && h === 12) return 'noon'
      return `${h % 12 || 12}${m ? ':' + pad(m) : ''} ${h < 12 ? 'a.m.' : 'p.m.'}`
    },
  }
  const formatDate = (date, format) =>
    format.replace(/\\(.)|([a-zA-Z])/g, (_, escaped, code) => escaped || (FORMATS[code] ? FORMATS[code](date) : code))

  // ---------- Saved state ----------
  const weekOf = (date) => formatDate(lastSunday(date), 'Y-m-d')

  function freshState() {
    const now = new Date()
    const when = (value, thisWeek, past) => {
      if (!value) return null
      const [hours, minutes] = value[1].split(':').map(Number)
      let date = addDays(now, value[0])
      date.setHours(hours, minutes, 0, 0)
      if (thisWeek) {
        // Keep "this week" samples on this week's board whatever day it is
        const start = lastSunday(now), end = thisSaturday(now)
        start.setMinutes(5)
        end.setMinutes(30, 0)
        date = new Date(Math.min(Math.max(date, start), end))
        if (past) date = new Date(Math.min(date, now))
      }
      return date.toISOString()
    }
    const { users, house, members, activities, pending, otherHouse, me } = JSON.parse(JSON.stringify(seed))
    const tasks = seed.tasks.map((t, i) => ({
      id: i + 1,
      title: t.title,
      status: t.status,
      user: t.user,
      by: t.by || null,
      due: when(t.due, t.thisWeek),
      completed: when(t.completed, t.thisWeek, true),
      repeat: t.repeat || null,
      photo: t.photo ? 'sample/' + t.photo : '',
    }))
    for (const user of users) if (user.photo) user.photo = 'sample/' + user.photo
    for (const m of members) m.points = tasks.filter((t) => t.status === 'done' && t.by === m.user).length
    return {
      week: weekOf(now), nextId: 1000, me, users, house, members, activities, pending, tasks,
      invites: [{ id: 3, house: otherHouse }], // only seen when not in a household
      requests: [],
      message: null,
    }
  }

  let state
  // Which account this tab is logged in to
  let account = 'sample'
  try { if (sessionStorage.getItem(ACCOUNT_KEY) === 'own') account = 'own' } catch { /* stay on the sample */ }
  function useAccount(name) {
    account = name
    state = null
    try { sessionStorage.setItem(ACCOUNT_KEY, name) } catch { /* lasts until the page is closed */ }
  }

  function readSaved(name) {
    try {
      const saved = JSON.parse(localStorage.getItem(STATE_KEYS[name]))
      // Start over each week, so the board never fills up with stale dates
      if (saved && saved.week === weekOf(new Date())) return saved
    } catch { /* storage blocked or corrupt */ }
    return null
  }
  function load() {
    const saved = readSaved(account)
    if (saved) state = saved
    if (state && state.week === weekOf(new Date())) return
    if (account === 'own') {
      useAccount('sample')
      state = readSaved('sample')
    }
    state = state || freshState()
  }
  function save() {
    try { localStorage.setItem(STATE_KEYS[account], JSON.stringify(state)) } catch { /* lasts until the page is closed */ }
  }
  // The house page also keeps its own copies of the decor, under "ourhouse:<what>:<house id>"
  function forgetDecor(houseId) {
    try {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith('ourhouse:') && (!houseId || key.endsWith(':' + houseId))) localStorage.removeItem(key)
      }
    } catch { /* nothing saved */ }
  }
  const signedIn = () => { try { return sessionStorage.getItem(SIGNED_IN_KEY) === 'yes' } catch { return false } }
  function setSignedIn(yes) {
    try { yes ? sessionStorage.setItem(SIGNED_IN_KEY, 'yes') : sessionStorage.removeItem(SIGNED_IN_KEY) } catch { /* stays as it was */ }
  }
  // Back to the start: the landing page, signed out, with the sample data as it was
  function reset() {
    setSignedIn(false)
    try { sessionStorage.removeItem(PAGE_KEY) } catch { /* nothing saved */ }
    try { for (const key of Object.values(STATE_KEYS)) localStorage.removeItem(key) } catch { /* nothing saved */ }
    forgetDecor()
    useAccount('sample')
    state = freshState()
    save()
  }

  // Logging in to the sample account always ends up on the sample household's dashboard
  function enterSample() {
    useAccount('sample')
    load()
    if (!myMembership()) {
      forgetDecor()
      state = freshState()
    }
    save()
  }
  // A new account knows the same made-up people, but has no household yet
  function newAccount(username) {
    useAccount('own')
    state = freshState()
    state.me = 2000
    state.nextId = 2001
    state.users.push({ id: state.me, username, email: '', bio: '', photo: '' })
  }
  const ownUsername = () => {
    const own = readSaved('own')
    return own && own.users.find((u) => u.id === own.me).username
  }

  const userById = (id) => state.users.find((u) => u.id === id)
  const me = () => userById(state.me)
  const myMembership = () => state.members.find((m) => m.user === state.me)
  const isAdmin = () => myMembership()?.role === 'admin'
  const doneBy = (id) => state.tasks.filter((t) => t.status === 'done' && t.by === id)

  // ---------- URLs ----------
  const PAGES = {
    landing: 'landing.html',
    dashboard: 'dashboard.html',
    'view members': 'view-members.html',
    'view profile': 'view-profile.html',
    'not joined': 'not-joined.html',
    'create household': 'create-household.html',
    register: 'register.html',
    login: 'login.html',
    logout: 'login.html', // Django logs out and redirects here
  }
  function urlFor(name, id) {
    if (PAGES[name]) return PAGES[name]
    if (name === 'photo') return state.tasks.find((t) => t.id === id)?.photo || ''
    if (name === 'profile photo') return userById(id)?.photo || ''
    const path = name.replace(/ /g, '-')
    return id === undefined ? path : `${path}/${id}`
  }

  // ---------- Django's template language (the parts OurHouse uses) ----------
  class Safe extends String {}
  const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' }
  const escapeHtml = (value) =>
    value.html ? value.html : value instanceof Safe ? String(value) : String(value).replace(/[&<>"']/g, (c) => ENTITIES[c])
  const unicodeEscape = (c) => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')
  const truthy = (v) => (Array.isArray(v) || v instanceof Safe ? v.length > 0 : Boolean(v))

  const FILTERS = {
    first: (v) => (v ? v[0] : ''),
    upper: (v) => String(v).toUpperCase(),
    length: (v) => v.length,
    default: (v, arg) => (truthy(v) ? v : arg),
    date: (v, arg) => (v ? formatDate(v, arg) : ''),
    escapejs: (v) => new Safe(String(v).replace(/[\\'"<>&=;`\u2028\u2029\x00-\x1f-]/g, unicodeEscape)),
    json_script: (v, id) =>
      new Safe(`<script id="${id}" type="application/json">${JSON.stringify(v).replace(/[<>&]/g, unicodeEscape)}</script>`),
  }

  function lookup(path, context) {
    if (/^(["']).*\1$/s.test(path)) return path.slice(1, -1)
    if (/^-?\d+$/.test(path)) return Number(path)
    let value = context
    for (const key of path.split('.')) {
      value = value?.[key]
      if (value === undefined || value === null) return value
    }
    return value
  }
  function evaluate(expression, context) {
    const [path, ...filters] = expression.match(/(?:[^|"']+|"[^"]*"|'[^']*')+/g).map((s) => s.trim())
    return filters.reduce((value, filter) => {
      const [, name, arg] = filter.match(/^(\w+)(?::(.*))?$/s)
      return FILTERS[name](value ?? '', arg && lookup(arg, context))
    }, lookup(path, context))
  }
  function test(condition, context) {
    const any = condition.split(' or ')
    if (any.length > 1) return any.some((c) => test(c, context))
    const all = condition.split(' and ')
    if (all.length > 1) return all.every((c) => test(c, context))
    const c = condition.trim()
    if (c.startsWith('not ')) return !test(c.slice(4), context)
    const comparison = c.match(/^(.+?) (==|!=) (.+)$/)
    if (comparison) {
      const same = evaluate(comparison[1], context) === evaluate(comparison[3], context)
      return comparison[2] === '==' ? same : !same
    }
    return truthy(evaluate(c, context))
  }

  // Turns a template into a tree of nodes
  const parsed = {}
  function parse(name) {
    if (parsed[name]) return parsed[name]
    if (!(name in templates)) throw new Error('Missing template: ' + name)
    const tokens = templates[name].split(/(\{%.*?%\}|\{\{.*?\}\}|\{#.*?#\})/)
    let i = 0
    function body(...until) {
      const nodes = []
      while (i < tokens.length) {
        const token = tokens[i++]
        if (token.startsWith('{{')) nodes.push({ type: 'value', expression: token.slice(2, -2).trim() })
        else if (token.startsWith('{%')) {
          const text = token.slice(2, -2).trim()
          const [tag, ...args] = text.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g)
          if (until.includes(tag)) return { nodes, tag, text }
          if (tag === 'if') {
            const branches = []
            let condition = text.slice(3)
            for (;;) {
              const part = body('elif', 'else', 'endif')
              branches.push({ condition, nodes: part.nodes })
              if (part.tag === 'endif') break
              condition = part.tag === 'else' ? null : part.text.slice(5)
            }
            nodes.push({ type: 'if', branches })
          } else if (tag === 'for') {
            const [, names, list] = text.match(/^for (.+) in (.+)$/)
            const part = body('empty', 'endfor')
            const empty = part.tag === 'empty' ? body('endfor').nodes : []
            nodes.push({ type: 'for', names: names.split(/,\s*/), list, nodes: part.nodes, empty })
          } else if (tag === 'block') {
            nodes.push({ type: 'block', name: args[0], nodes: body('endblock').nodes })
          } else nodes.push({ type: tag, args })
        } else if (token && !token.startsWith('{#')) nodes.push({ type: 'text', text: token })
      }
      return { nodes }
    }
    return (parsed[name] = body().nodes)
  }

  function render(name, context) {
    // Follow {% extends %} up to the base page; the most specific version of a block wins
    const blocks = {}
    let nodes = parse(name)
    for (;;) {
      for (const node of nodes) if (node.type === 'block' && !blocks[node.name]) blocks[node.name] = node.nodes
      const parent = nodes.find((node) => node.type === 'extends')
      if (!parent) break
      nodes = parse(lookup(parent.args[0], context))
    }

    const draw = (list, scope) => list.map((node) => drawNode(node, scope)).join('')
    function drawNode(node, scope) {
      switch (node.type) {
        case 'text': return node.text
        case 'value': return escapeHtml(evaluate(node.expression, scope) ?? '')
        case 'block': return draw(blocks[node.name] || node.nodes, scope)
        case 'if': {
          const branch = node.branches.find((b) => b.condition === null || test(b.condition, scope))
          return branch ? draw(branch.nodes, scope) : ''
        }
        case 'for': {
          const items = evaluate(node.list, scope) || []
          if (!items.length) return draw(node.empty, scope)
          return items.map((item) => {
            const values = node.names.length > 1 ? item : [item]
            return draw(node.nodes, { ...scope, ...Object.fromEntries(node.names.map((n, k) => [n, values[k]])) })
          }).join('')
        }
        case 'include': return draw(parse(lookup(node.args[0], scope)), scope)
        case 'static': return 'static/' + lookup(node.args[0], scope).replace(/\.png$/, '.avif') // see IMAGES in build.mjs
        case 'url': return escapeHtml(urlFor(lookup(node.args[0], scope), node.args[1] && evaluate(node.args[1], scope)))
        case 'csrf_token': return '<input type="hidden" name="csrfmiddlewaretoken" value="demo">'
        case 'now': return 'demo' // only used to get around the browser cache
        case 'load': case 'extends': return ''
        default: throw new Error('Unsupported template tag: ' + node.type)
      }
    }
    return draw(nodes, context)
  }

  // ---------- Forms: the markup Django generates for forms.py ----------
  const field = (label, name, control, gap = '') =>
    `<p>\n    <label for="id_${name}">${label}:</label>\n    ${control}\n    \n    \n${gap}  </p>`
  const select = (name, options, selected = options[0][0]) =>
    `<select name="${name}" id="id_${name}">\n` +
    options.map(([value, label]) => `  <option value="${value}"${value === selected ? ' selected' : ''}>${escapeHtml(label)}</option>\n`).join('\n') +
    '\n</select>'
  const GAP = '      \n    \n'
  const REPEATS = [['', 'None'], ['day', 'Daily'], ['week', 'Weekly'], ['month', 'Monthly'], ['year', 'Yearly']]
  const ACTIVITIES = {
    movies: 'Movie Nights', cooking: 'Cooking Together', drawing: 'Drawing / Art', gaming: 'Gaming',
    music: 'Music', sports: 'Sports / Exercise', other: 'Other',
  }
  // A text input and its errors
  function input(type, name, maxlength, value, messages = []) {
    const errors = [...messages]
    if (errors.length) {
      errors.html = `<ul class="errorlist" id="id_${name}_error">${errors.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>`
    }
    const invalid = errors.length ? ` aria-invalid="true" aria-describedby="id_${name}_error"` : ''
    const html = `<input type="${type}" name="${name}"${value ? ` value="${escapeHtml(value)}"` : ''} maxlength="${maxlength}" required${invalid} id="id_${name}">`
    return Object.assign(new Safe(html), { errors })
  }
  // A whole form: templates can loop over its fields or pick one by name
  function formOf(fields, nonFieldErrors = []) {
    const list = Object.values(fields)
    const hasErrors = nonFieldErrors.length > 0 || list.some((f) => f.errors.length > 0)
    return Object.assign(list, fields, { errors: hasErrors, non_field_errors: nonFieldErrors })
  }

  const forms = {
    // Prefilled, so visitors can just press the button
    login: () => formOf({
      username: input('text', 'username', 20, seed.users.find((u) => u.id === seed.me).username),
      password: input('password', 'password', 200, 'demo-password'),
    }),
    // Like Django, this never puts a password back into the page
    register: ({ username, email } = {}, errors = {}) => formOf({
      username: input('text', 'username', 20, username, errors.username),
      email: input('email', 'email', 50, email, errors.email),
      password: input('password', 'password', 200, '', errors.password),
      confirm_password: input('password', 'confirm_password', 200, '', errors.confirm_password),
    }, errors.form),
    task() {
      const people = state.members.map((m) => userById(m.user)).sort((a, b) => (a.username < b.username ? -1 : 1))
      return { as_p: new Safe([
        field('Title', 'title', '<input type="text" name="title" maxlength="30" required id="id_title">'),
        field('Date due', 'date_due', '<input type="datetime-local" name="date_due" id="id_date_due">'),
        field('Repeat status', 'repeat_status', select('repeat_status', REPEATS)),
        field('User assigned', 'user_assigned', select('user_assigned', [['', 'None'], ...people.map((u) => [u.id, u.username])]), GAP),
      ].join('\n\n  \n  ')) }
    },
    upload: () => ({ as_p: new Safe(field('Photo', 'photo', '<input type="file" name="photo" accept="image/*" id="id_photo">', GAP)) }),
    activity: () => ({ activity_type: new Safe('<input type="text" name="activity_type" placeholder="e.g. Movie night" maxlength="100" required id="id_activity_type">') }),
    invite: () => new Safe(`<div>\n    <label for="id_email">Invite by email:</label>\n\n\n\n<input type="email" name="email" maxlength="320" required id="id_email">\n    \n${GAP}</div>`),
    request: () => ({ as_p: new Safe(field('Household ID', 'house_id', '<input type="number" name="house_id" min="0" max="9999" required id="id_house_id">', GAP)) }),
    house: ({ name, activities } = {}, errors = {}) => formOf({
      name: input('text', 'name', 100, name, errors.name),
      activities: Object.assign(new Safe(select('activities', Object.entries(ACTIVITIES), activities)), { errors: [] }),
    }),
  }

  // ---------- views.py: helpers ----------
  const lower = (value) => String(value ?? '').trim().toLowerCase()
  const activityKey = (name) =>
    ACTIVITIES[name] ? name : Object.keys(ACTIVITIES).find((key) => ACTIVITIES[key] === name) || name

  function houseStats() {
    const { house } = state
    const stats = {}
    for (const name of Object.keys(state.activities)) {
      const key = activityKey(name)
      stats[key] = stats[key] || { key, name: ACTIVITIES[key] || name, count: 0 }
      stats[key].count += state.activities[name]
    }
    const addIfMissing = (key, name) => {
      if (key && !Object.keys(stats).some((k) => lower(k) === lower(key))) stats[key] = { key, name, count: 0 }
    }
    addIfMissing(house.activities, ACTIVITIES[house.activities])
    for (const name of house.graphic_state.activity_types || []) addIfMissing(name, name)
    for (const [key, button] of Object.entries(house.graphic_state.activity_button_state || {})) {
      addIfMissing(button.key || key, button.label || button.key || key)
    }
    return Object.values(stats).sort((a, b) => (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1))
  }

  // Prints in Django's default format, and still works with the |date filter
  function displayDate(value) {
    if (!value) return null
    const date = new Date(value)
    date.toString = () => formatDate(date, 'N j, Y, P')
    return date
  }
  // A task the way the templates see it
  const taskView = (t) => ({
    id: t.id, title: t.title, repeat_status: t.repeat, user_assigned: t.user ? userById(t.user) : null,
    date_due: displayDate(t.due), date_completed: displayDate(t.completed),
  })
  const completedBetween = (start, end) => (t) => t.completed && toDate(t.completed) >= start && toDate(t.completed) <= end

  function boardContext(view) {
    if (!['my', 'all', 'past'].includes(view)) view = 'my'
    const now = new Date(), start = lastSunday(now), end = thisSaturday(now)
    const tasks = view === 'my' ? state.tasks.filter((t) => t.user === state.me) : state.tasks
    const byDue = (a, b) => (toDate(a.due) || 0) - (toDate(b.due) || 0) || a.id - b.id
    const todo = view === 'past' ? [] : tasks.filter((t) => t.status === 'todo').sort(byDue)
    const pending = view === 'past' ? [] : tasks.filter((t) => t.status === 'pending').sort(byDue)
    const done = tasks.filter((t) => t.status === 'done').filter(completedBetween(start, end))
    const { message } = state
    if (message) { state.message = null; save() }
    return {
      message,
      task_view: view,
      is_admin: isAdmin(),
      overdue_tasks: todo.filter((t) => t.due && toDate(t.due) <= now).map(taskView),
      todo_tasks: [
        ...todo.filter((t) => t.due && toDate(t.due) > now && toDate(t.due) <= end),
        ...todo.filter((t) => !t.due),
      ].map(taskView),
      pending_tasks: pending.map(taskView),
      completed_tasks: done.sort((a, b) => b.id - a.id).map(taskView),
    }
  }

  const sharedContext = () => ({
    request: { user: me() },
    household: { ...state.house, get_activities_display: ACTIVITIES[state.house.activities] },
    profile: me(),
    house_stats: houseStats(),
    house_activity_form: forms.activity(),
    chores_completed: doneBy(state.me).length,
  })
  const memberView = (m) => ({ id: m.id, role: m.role, user: userById(m.user) })
  const pendingView = (type) => state.pending.filter((p) => p.type === type).map((p) => ({ id: p.id, user: userById(p.user) }))

  // ---------- views.py: pages ----------
  // Each returns HTML, or { redirect } when Django would redirect
  const needsHouse = (page) => (query) => (myMembership() ? page(query) : { redirect: PAGES['not joined'] })
  const needsNoHouse = (page) => (query) => (myMembership() ? { redirect: PAGES.dashboard } : page(query))

  const pages = {
    // The one page with a change: Get Started opens the login page, which is filled in for the
    // sample account, instead of registering. Registering is still linked from the login page.
    'landing.html': () => render('ourhouse/landing.html', {}).replace(
      '<a href="register.html" class="landing-btn">Get Started</a>',
      '<a href="login.html" class="landing-btn">Get Started</a>'
    ),
    // Logging out leads here, so showing either of these pages signs out, as it does in Django
    'login.html': () => { setSignedIn(false); return render('ourhouse/login.html', { form: forms.login() }) },
    'register.html': () => { setSignedIn(false); return render('ourhouse/register.html', { form: forms.register() }) },
    'dashboard.html': needsHouse((query) => render('ourhouse/tasks.html', {
      ...sharedContext(),
      ...boardContext(query.get('view') || 'my'),
      timespan: [lastSunday(new Date()), thisSaturday(new Date())],
      task_form: forms.task(), edit_form: forms.task(), mark_pending_form: forms.upload(),
    })),
    'view-members.html': needsHouse(() => render('ourhouse/view_members.html', {
      ...sharedContext(),
      members: state.members.map((m) => [memberView(m), userById(m.user), doneBy(m.user).length]),
      is_admin: isAdmin(),
      form: forms.invite(),
    })),
    'view-profile.html': needsHouse(() => {
      const mine = doneBy(state.me)
      const onTime = mine.filter((t) => !t.due || toDate(t.completed) < toDate(t.due)).length
      return render('ourhouse/profile.html', {
        ...sharedContext(),
        points: myMembership().points,
        on_time_rate: mine.length ? Math.round((onTime / mine.length) * 100) : 0,
        leaderboard: [...state.members].sort((a, b) => b.points - a.points).map((m) => ({
          username: userById(m.user).username,
          chores_completed: doneBy(m.user).length,
          points: m.points,
          is_admin: m.role === 'admin',
          profile: { photo: userById(m.user).photo, user: userById(m.user) },
        })),
      })
    }),
    'not-joined.html': needsNoHouse(() => render('ourhouse/not_joined.html', {
      request: { user: me() }, invites: state.invites, requests: state.requests, form: forms.request(),
    })),
    'create-household.html': needsNoHouse(() => render('ourhouse/create_house.html', { form: forms.house() })),
  }

  // Smaller pieces of HTML the dashboard fetches
  const weeksAgo = (weeks) => {
    const date = addDays(new Date(), -7 * weeks)
    return [lastSunday(date), thisSaturday(date)]
  }
  const partials = {
    'task-list-partial': (query) => render('ourhouse/task_list_partial.html', boardContext(query.get('view') || 'my')),
    'past-task-groups': () => {
      const groups = []
      for (let week = 1; week <= 26; week++) {
        const [start, end] = weeksAgo(week)
        if (state.tasks.some(completedBetween(start, end))) groups.push([week, displayDate(start), displayDate(end)])
      }
      return render('ourhouse/past_boards.html', { past_task_groups: groups })
    },
    'past-task-for-week': (query, week) => render('ourhouse/past_board.html', {
      past_tasks: state.tasks.filter(completedBetween(...weeksAgo(week))).map(taskView),
    }),
    'get-join-requests': () => render('ourhouse/join_requests_partial.html', {
      incoming_requests: pendingView('outgoing'), outgoing_requests: pendingView('incoming'),
    }),
  }

  // ---------- views.py: actions ----------
  const fail = (errors) => ({ success: false, ...(typeof errors === 'string' ? { error: errors } : { errors }) })
  const MAX_UPLOAD = 5000000
  const SAMPLE_PHOTO = 'sample-photo.svg'

  // Shrinks an uploaded photo so it fits in the browser's storage
  async function readPhoto(file) {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.8)
  }

  function saveTask(form, task) {
    const title = (form.get('title') || '').trim()
    const due = form.get('date_due') ? new Date(form.get('date_due')) : null
    const repeat = form.get('repeat_status') || null
    const user = Number(form.get('user_assigned')) || null
    const errors = {}
    if (!title) errors.title = ['Task name cannot be empty.']
    if (repeat && !due) errors.repeat_status = ['Must enter a date to repeat this task from!']
    if (state.tasks.some((t) => t !== task && t.status === 'todo' && t.user === user && lower(t.title) === lower(title))) {
      errors.title = ['A task with this name already exists for that user in this house.']
    }
    if (Object.keys(errors).length) return fail(errors)
    Object.assign(task, { title, repeat, user, due: due && due.toISOString() })
    return { success: true }
  }

  // update_repeats in views.py
  function nextRepeat(task) {
    if (!task.repeat || !task.due) return
    const now = new Date(), due = new Date(task.due)
    const weekday = (d) => (d.getDay() + 6) % 7 // Monday is 0, as in Python
    let next
    if (task.repeat === 'day') {
      next = addDays(due, 1)
      if (next <= now) next = addDays(now, 1)
    } else if (task.repeat === 'week') {
      next = addDays(due, 7)
      if (next <= now) next = addDays(now, 7 + weekday(due) - weekday(now))
    } else if (task.repeat === 'month') {
      next = addDays(due, 28)
      if (next <= now) next = addDays(now, 28 + due.getDate() - next.getDate())
    } else {
      next = new Date(due)
      do next.setFullYear(next.getFullYear() + 1)
      while (next <= now)
    }
    next.setHours(due.getHours(), due.getMinutes())
    state.tasks.push({ ...task, id: state.nextId++, status: 'todo', by: null, completed: null, photo: '', due: next.toISOString() })
  }

  function createActivity(raw) {
    const name = (raw || '').trim()
    const graphic = state.house.graphic_state
    const error = (text) => fail({ activity_type: [text] })
    if (!name) return error('Activity cannot be empty.')
    if (name.length > 15) return error('Activity must be 15 characters or fewer.')
    const keyOf = (value) =>
      Object.keys(ACTIVITIES).find((k) => k === lower(value) || lower(ACTIVITIES[k]) === lower(value)) || lower(value)
    const existing = new Set([
      state.house.activities,
      ...Object.keys(state.activities),
      ...(graphic.activity_types || []),
      ...Object.entries(graphic.activity_button_state || {}).flatMap(([key, button]) => [key, button.key, button.label]),
    ].filter(Boolean).map(keyOf))
    if (existing.has(keyOf(name))) return error('This activity already exists for your household.')
    if (existing.size >= 5) return error('You can only have up to 5 activities. Delete one before adding another.')
    graphic.activity_types = [...(graphic.activity_types || []), name]
    return { success: true, house_stats: houseStats() }
  }

  function enterHouse(house, members) {
    forgetDecor(house.id)
    Object.assign(state, {
      house: { id: house.id, name: house.name, activities: house.activities, graphic_state: {} },
      members, tasks: [], activities: {}, pending: [], invites: [], requests: [],
    })
  }

  const REQUIRED = 'This field is required.'
  const actions = {
    // Any username and password will do. The password isn't even looked at.
    'login.html': (form) => {
      const own = ownUsername()
      if (own && own === (form.get('username') || '').trim()) {
        useAccount('own')
        load()
      } else enterSample()
      setSignedIn(true)
      return { redirect: PAGES.dashboard }
    },
    // RegisterForm in forms.py. The passwords are only compared, and the email is only checked.
    'register.html': (form) => {
      const username = (form.get('username') || '').trim()
      const email = (form.get('email') || '').trim()
      const password = form.get('password'), confirm = form.get('confirm_password')
      const errors = {}
      if (!username) errors.username = [REQUIRED]
      else if (seed.users.some((u) => u.username === username) || username === ownUsername()) errors.username = ['Username is already taken.']
      if (!email) errors.email = [REQUIRED]
      else if (seed.users.some((u) => u.email === email)) errors.email = ['Account with this email already exists']
      if (!password) errors.password = [REQUIRED]
      if (!confirm) errors.confirm_password = [REQUIRED]
      if (password && confirm && password !== confirm) errors.form = ['Passwords did not match.']
      if (Object.keys(errors).length) {
        const typed = { username: form.get('username'), email: form.get('email') }
        return { html: render('ourhouse/register.html', { form: forms.register(typed, errors) }) }
      }
      newAccount(username)
      setSignedIn(true)
      return { redirect: PAGES.dashboard } // which sends people without a household on to create or join one
    },
    'create-task': (form) => {
      const task = { id: state.nextId, status: 'todo', by: null, completed: null, photo: '' }
      const result = saveTask(form, task)
      if (!result.success) return result
      state.nextId++
      state.tasks.push(task)
      if (task.due && toDate(task.due) > thisSaturday(new Date())) state.message = 'Added task to future board!'
      return result
    },
    'edit-task': (form, id) => {
      if (!isAdmin()) return fail('Only the admin can edit tasks.')
      return saveTask(form, state.tasks.find((t) => t.id === id))
    },
    'mark-pending': async (form, id) => {
      const photo = form.get('photo')
      if (!photo || !photo.size) return fail({ photo: ['You must upload an image'] })
      if (!photo.type.startsWith('image')) return fail({ photo: ['File type is not image'] })
      if (photo.size > MAX_UPLOAD) return fail({ photo: [`File too big (max size is ${MAX_UPLOAD} bytes)`] })
      const url = photo.name === SAMPLE_PHOTO ? 'sample/all-done.svg' : await readPhoto(photo)
      load() // the state may have changed while the photo was being read
      Object.assign(state.tasks.find((t) => t.id === id), { photo: url, status: 'pending', by: state.me })
      return { success: true }
    },
    'verify-completion': (form, id) => {
      if (!isAdmin()) return fail('Only admin can verify.')
      const task = state.tasks.find((t) => t.id === id)
      const wasDone = task.status === 'done'
      nextRepeat(task)
      task.status = 'done'
      task.completed = new Date().toISOString()
      const member = state.members.find((m) => m.user === task.by)
      if (!wasDone && member) member.points++
      return { success: true, chores_completed: doneBy(task.by).length }
    },
    'save-graphic-state': (patch) => {
      Object.assign(state.house.graphic_state, patch)
      return { success: true, graphic_state: state.house.graphic_state }
    },
    'log-house-activity': (form) => {
      if (form.get('source') !== 'rive') return createActivity(form.get('activity_type'))
      const type = (form.get('activity_type') || '').trim()
      const name = Object.keys(state.activities).find((k) => lower(k) === lower(type)) || type
      state.activities[name] = (state.activities[name] || 0) + 1
      return { success: true, house_stats: houseStats() }
    },
    'delete-house-activity': (form) => {
      const key = (form.get('activity_key') || '').trim()
      const graphic = state.house.graphic_state
      if (activityKey(key) === state.house.activities) return fail('You cannot delete the household default activity.')
      const names = [key, activityKey(key), ACTIVITIES[key]].filter(Boolean).map(lower)
      const matches = (value) => names.includes(lower(value))
      for (const name of Object.keys(state.activities)) if (matches(name)) delete state.activities[name]
      graphic.activity_types = (graphic.activity_types || []).filter((name) => !matches(name))
      graphic.activity_button_state = Object.fromEntries(Object.entries(graphic.activity_button_state || {})
        .filter(([k, button]) => !matches(k) && !matches(button.key) && !matches(button.label)))
      return { success: true, house_stats: houseStats() }
    },
    'view-profile.html': async (form) => {
      const username = (form.get('username') || '').trim()
      const bio = (form.get('bio') || '').trim()
      const photo = form.get('photo')
      if (!username) return fail({ username: ['This field is required.'] })
      if (bio.length > 30) return fail({ bio: [`The bio can contain at most 30 characters (it has ${bio.length}).`] })
      if (state.users.some((u) => u.id !== state.me && u.username === username)) return fail({})
      const url = photo && photo.size ? await readPhoto(photo) : null
      load()
      Object.assign(me(), { username, bio }, url && { photo: url })
      return { success: true }
    },
    'view-members.html': (form) => {
      const error = (message) => fail({ email: [{ message, code: '' }] })
      const user = state.users.find((u) => u.email === form.get('email'))
      if (!user) return error('No account found with that email address.')
      if (state.members.some((m) => m.user === user.id)) return error('This user is already a member of your household.')
      if (state.pending.some((p) => p.user === user.id)) return error('A request for this user already exists! Check incoming invites, maybe?')
      state.pending.push({ id: state.nextId++, user: user.id, type: 'incoming' })
      return { success: true }
    },
    'make-admin': (form, id) => {
      if (!isAdmin()) return fail('Not authorized')
      myMembership().role = 'housemate'
      state.members.find((m) => m.id === id).role = 'admin'
      return { success: true }
    },
    'add-member': (form, id) => {
      const request = state.pending.find((p) => p.id === id)
      if (!request) return fail('Request does not exist or has been deleted!')
      const member = { id: state.nextId++, user: request.user, role: 'housemate', points: 0 }
      state.members.push(member)
      state.pending = state.pending.filter((p) => p !== request)
      return {
        success: true,
        member_html: render('ourhouse/member_row_partial.html', {
          member: memberView(member), mem_profile: userById(member.user), total_chores: 0, is_admin: isAdmin(),
        }),
      }
    },
    'leave-household': () => {
      const leaving = myMembership()
      state.members = state.members.filter((m) => m !== leaving)
      if (leaving.role === 'admin' && state.members[0]) state.members[0].role = 'admin'
      Object.assign(me(), { bio: '', photo: '' })
      return { redirect: PAGES['not joined'] }
    },
    'create-household.html': (form) => {
      const name = (form.get('name') || '').trim()
      if (!name) {
        const typed = { name: form.get('name'), activities: form.get('activities') }
        return { html: render('ourhouse/create_house.html', { form: forms.house(typed, { name: [REQUIRED] }) }) }
      }
      const id = Math.max(state.house.id, seed.otherHouse.id) + 1
      enterHouse(
        { id, name, activities: form.get('activities') },
        [{ id: state.nextId++, user: state.me, role: 'admin', points: 0 }]
      )
      return { redirect: PAGES.dashboard }
    },
    'accept-invite': (form, id) => {
      const { house } = state.invites.find((i) => i.id === id)
      enterHouse(house, [
        { id: state.nextId++, user: house.owner, role: 'admin', points: 0 },
        { id: state.nextId++, user: state.me, role: 'housemate', points: 0 },
      ])
      return { success: true }
    },
    'delete-invite': (form, id) => {
      state.invites = state.invites.filter((i) => i.id !== id)
      state.requests = state.requests.filter((r) => r.id !== id)
      return { success: true }
    },
    'membership-view-or-request': (form) => {
      const current = state.members.length ? [state.house] : [] // a house nobody lives in is deleted
      const house = [...current, seed.house, seed.otherHouse].find((h) => h.id === Number(form.get('house_id')))
      if (!house) return fail({ house_id: ['A Household with this ID does not exist.'] })
      if ([...state.invites, ...state.requests].some((p) => p.house.id === house.id)) {
        return fail({ house_id: ['You can only send one household request at a time. Delete your previous request before trying to send another one.'] })
      }
      const request = { id: state.nextId++, house: { id: house.id, name: house.name } }
      state.requests.push(request)
      return { success: true, req_id: request.id, house_name: house.name }
    },
  }

  // ---------- Answering the pages' requests ----------
  // "edit-task/3?x=y" -> { name: 'edit-task', id: 3, query }
  function route(url) {
    const target = new URL(url, location.href)
    if (!target.href.startsWith(BASE.href)) return null
    const [name, id] = target.pathname.slice(BASE.pathname.length).split('/')
    return { name, id: Number(id), query: target.searchParams }
  }
  async function act({ name, id }, body) {
    load()
    const result = await actions[name](body, id)
    save()
    return result
  }

  const realFetch = window.fetch.bind(window)
  window.fetch = async (url, options = {}) => {
    const to = route(typeof url === 'string' ? url : url.url || String(url))
    if (to && options.method === 'POST' && actions[to.name]) {
      const body = typeof options.body === 'string' ? JSON.parse(options.body) : options.body
      return new Response(JSON.stringify(await act(to, body)))
    }
    const page = to && (partials[to.name] || pages[to.name])
    if (page) {
      load()
      const html = page(to.query, to.id)
      return new Response(html.redirect ? pages[html.redirect](new URLSearchParams()) : html)
    }
    return realFetch(url, options)
  }

  // Forms that load a new page instead of using fetch
  async function submitForm(form) {
    const data = new FormData(form)
    // Don't leave typed passwords sitting in the page
    for (const field of form.querySelectorAll('input[type=password]')) field.value = ''
    const result = await act(route(form.action), data)
    if (result.redirect) {
      leaveFor(result.redirect)
      return
    }
    // Show the form again with its errors
    const page = new DOMParser().parseFromString(result.html, 'text/html')
    document.querySelector('.left-panel').innerHTML = page.querySelector('.left-panel').innerHTML
  }
  HTMLFormElement.prototype.submit = function () { submitForm(this) }
  window.addEventListener('submit', (event) => {
    if (event.defaultPrevented) return
    event.preventDefault()
    submitForm(event.target)
  })

  // "Mark done" asks for a photo as proof. Have a sample one ready, so visitors
  // don't need to find a picture of a clean kitchen.
  document.addEventListener('DOMContentLoaded', () => {
    const open = window.openMarkPendingModal
    window.openMarkPendingModal = (url) => {
      open(url)
      const input = document.querySelector('#markPendingForm input[type=file]')
      if (!input || input.files.length) return
      const transfer = new DataTransfer()
      transfer.items.add(new File(['<svg xmlns="http://www.w3.org/2000/svg"/>'], SAMPLE_PHOTO, { type: 'image/svg+xml' }))
      input.files = transfer.files
    }
  })

  // Links and the app's own scripts ask for the next page too
  if (host) {
    window.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]')
      if (!link || event.defaultPrevented || link.getAttribute('href').startsWith('#') || !showing()) return
      if (link.target || link.hasAttribute('download') || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      leaveFor(link.href)
    })
    // Like `location.href = ...` in not_joined.html (where the browser supports this)
    if (window.navigation) {
      window.navigation.addEventListener('navigate', (event) => {
        if (!showing() || !event.cancelable || event.hashChange || event.downloadRequest || event.destination.sameDocument) return
        if (event.navigationType !== 'push' && event.navigationType !== 'replace') return
        if (!route(event.destination.url)) return
        event.preventDefault()
        host.go(event.destination.url)
      })
    }
    // The page around the app keeps the history (Back goes to the page before), because steps added
    // here would belong to a frame that is later emptied
    history.pushState = history.replaceState.bind(history)
  }

  // Inside the portfolio page: let it keep scrolling
  if (isPreview) {
    window.addEventListener('wheel', (event) => {
      for (let el = event.target; el instanceof Element; el = el.parentElement) {
        const scrollable = /auto|scroll/.test(getComputedStyle(el).overflowY)
        const room = event.deltaY < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1
        if (scrollable && room) return
      }
      window.parent.scrollBy({ top: event.deltaY, behavior: 'instant' })
    }, { passive: true })
  }

  // For frames.js. shown: this page is drawn (not a redirect). drawn(canvas): a WebGL canvas has drawn.
  // nowShowing(): this page has just appeared (it loaded out of sight, maybe a while ago).
  // wake(): draw again now, rather than at the next check, as this page is about to appear.
  window.OurHouseDemo = { reset, shown: false, drawn: (canvas) => drawnCanvases.has(canvas), nowShowing: () => { remember(); wake() }, wake: () => wake() }

  // ---------- Show the page ----------
  const { name, query } = route(location.href)
  load()
  save()
  // Like @login_required in views.py: every page but these needs signing in first
  const PUBLIC = [PAGES.landing, PAGES.login, PAGES.register]
  let html = signedIn() || PUBLIC.includes(name) ? pages[name](query) : { redirect: PAGES.login }
  // The portfolio page shouldn't download the 6 MB effects script for a page with no effects on it, like the dashboard
  if (isPreview && !html.redirect && !/id="(beams|antigravity|grainient)-root"/.test(html)) {
    html = html.replace(/<script src="static\/ourhouse\/js\/beams\.js"><\/script>/, '')
  }
  // The page showing, so a refresh comes back to it. In the page around the app, a page loads out of
  // sight first, so frames.js says when it is showing instead.
  function remember() {
    try { sessionStorage.setItem(PAGE_KEY, name + location.search) } catch { /* a refresh starts over */ }
  }
  if (!html.redirect && !host) remember()
  if (html.redirect) location.replace(html.redirect)
  else if (window.top === window && (name === 'login.html' || name === 'register.html')) {
    // Opened in its own tab: add the demo bar, which says not to use a real password
    location.replace('../index.html?page=' + name)
  } else {
    window.OurHouseDemo.shown = true
    // Use this site's copies of the libraries the app loads from unpkg.com
    document.write(html
      .replace('https://unpkg.com/@rive-app/canvas', 'vendor/rive.js')
      .replace('https://unpkg.com/react@18/umd/', 'vendor/')
      .replace('https://unpkg.com/react-dom@18/umd/', 'vendor/'))
  }
})()
