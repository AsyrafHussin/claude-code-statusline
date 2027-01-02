import { describe, expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

// The switches through the real hooks: a band drawn, its buttons pressed, Bash calls judged. git is
// answered from a small made-up disk: /code/sokmo is a plain folder, the rest are repos

const REPOS: Record<string, string> = {
  '/code/sokmo/app': '/code/sokmo/app/.git',
  '/code/sokmo/new': '/code/sokmo/new/.git',
  '/code/sokmo-old/app': '/code/sokmo-old/app/.git',
  '/private/tmp/wt': '/code/sokmo/app/.git',
}
const AUTO = { commit: true, push: true }
const ASK = { commit: false, push: false }

// The world beneath the band, with what the store holds
const world = (on: On, cwd: string, stored: Record<string, unknown> = {}, gitFails = false) => {
  const store = new Map(Object.entries(stored))
  const seen = { store, clock: mock.clock(on, { now: 1_800_000_000_000 }) }
  mock.env(on, {})
  on('store.get', (_$, e) => ({ value: store.get(e.key) }))
  on('store.set', (_$, e) => {
    store.set(e.key, e.value)
    return { value: undefined }
  })
  on('session.start', (_$, e) => ({ cwd: e.cwd }))
  on('session.cwd', () => ({ value: cwd }))
  on('session.id', () => ({ value: 's1' }))
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.usage', () => ({ value: { startedAt: 1_800_000_000_000, context: { window: 200_000 }, rateLimits: [] } }) as never)
  on('agent.list', () => ({ value: [] }))
  on('command.register', () => ({ value: undefined }) as never)
  on('ui.notice', () => ({ value: undefined }) as never)
  on('tool.call', () => ({ result: 'ran' }) as never)
  on('tool.check', () => ({ decision: 'allow' }))
  on('classic.PreToolUse', () => ({}))
  on('classic.PostToolUse', () => ({}))
  on('process.run', (_$, e) => {
    const [program, , dir = '', ...args] = e.argv
    const said = (stdout: string, exitCode = 0, stderr = '') => ({
      value: { exitCode, stdout, stderr, isStdoutTruncated: false, isStderrTruncated: false },
    })
    if (program === 'date') return said('2026-10-02|11:42 AM|11|42|00\n')
    if (program === 'realpath') return said(`${e.argv[1]}\n`)
    if (program !== 'git') return said('', 1)
    if (gitFails) return said('', 128, 'fatal: detected dubious ownership in repository')
    const common = REPOS[dir]
    if (common === undefined) return said('', 128, 'fatal: not a git repository (or any of the parent directories): .git')
    if (args.includes('--show-toplevel')) return said(`${dir}\n`)
    if (args.includes('--git-common-dir')) return said(`${common}\n`)
    if (args[0] === 'status') return said('# branch.oid abcdef1234\n# branch.head main\n')
    return said('', 1)
  })
  return seen
}

const band = async ($: Engine, seen: { clock: { settle: () => Promise<void> } }, cwd: string) => {
  await $.session.start({ cwd, surface: 'terminal', isInteractive: true })
  // The hook starts the first refresh without waiting for it
  await seen.clock.settle()
  return $.ui.mount({
    plugin: 'statusline-band',
    surface: 'terminal',
    component: 'AbovePrompt',
    props: { hasSurvey: false, isWorking: false, bodyColumns: 160 } as never,
  })
}

// The switches as the band words them, such as "commit auto · push ask"
const shown = async (ui: { findAll: (query: { type: string; text: RegExp }) => Promise<{ text: string }[]> }) =>
  /commit \w+ · push \w+/.exec((await ui.findAll({ type: 'Box', text: /commit (?:auto|ask)/ })).pop()?.text ?? '')?.[0]

describe('switches of a folder', () => {
  test('a folder that is no repo shows its switches, and a click flips them', async ($, on) => {
    const seen = world(on, '/code/sokmo')
    const ui = await band($, seen, '/code/sokmo')
    expect(await shown(ui)).toBe('commit ask · push ask')
    await ui.press({ key: 'switch-commit' })
    expect(await shown(ui)).toBe('commit auto · push ask')
    expect(seen.store.get('git-auto-folders-v1')).toEqual({ '/code/sokmo': { commit: true, push: false } })
    expect(seen.store.get('git-auto-v1')).toBe(undefined)
  })

  test('a repo git cannot read does not pass for a folder', async ($, on) => {
    const seen = world(on, '/code/sokmo/app', {}, true)
    const ui = await band($, seen, '/code/sokmo/app')
    expect(await ui.find({ key: 'switch-commit' })).toBe(undefined)
  })

  test("a repo's click on an inherited auto sets that repo to ask", async ($, on) => {
    const seen = world(on, '/code/sokmo/app', { 'git-auto-folders-v1': { '/code/sokmo': AUTO } })
    const ui = await band($, seen, '/code/sokmo/app')
    expect(await shown(ui)).toBe('commit auto · push auto')
    await ui.press({ key: 'switch-push' })
    expect(await shown(ui)).toBe('commit auto · push ask')
    expect(seen.store.get('git-auto-v1')).toEqual({ '/code/sokmo/app': { commit: true, push: false } })
    expect(seen.store.get('git-auto-folders-v1')).toEqual({ '/code/sokmo': AUTO })
  })
})

// Stands above the band and notes in the store what its hook answered for the last Bash call
const witness = {
  name: 'witness',
  tier: 'prepend' as const,
  register(on: On) {
    on('classic.PreToolUse', async ($, e, next) => {
      const said = await next(e)
      const verdict: string = said.ask !== undefined ? 'ask' : said.allow ? 'allow' : 'pass'
      await $.store.set('verdict', verdict)
      return said
    })
  },
}

// A Bash call as Claude makes it; the engine's own type for it is too deep for the compiler here
const bash = ($: Engine, command: string) =>
  ($.tool.call as unknown as (input: { tool: string; command: string }) => Promise<unknown>)({ tool: 'Bash', command })

describe('a Bash call judged', () => {
  const push = (dir: string) => `git -C ${dir} push`
  const folderAuto = { 'git-auto-folders-v1': { '/code/sokmo': AUTO } }
  // Each command, whether it asks, and the switches it is judged by
  const cases: [string, string, boolean, Record<string, unknown>][] = [
    ['a repo in the folder runs', push('/code/sokmo/app'), false, folderAuto],
    ['a new repo in the folder runs', push('/code/sokmo/new'), false, folderAuto],
    ['a repo set to ask asks', push('/code/sokmo/app'), true, { ...folderAuto, 'git-auto-v1': { '/code/sokmo/app': ASK } }],
    ['a worktree outside the folder runs', push('/private/tmp/wt'), false, folderAuto],
    ['a folder of nearly the same name asks', push('/code/sokmo-old/app'), true, folderAuto],
    ['a force push asks', `${push('/code/sokmo/app')} --force`, true, folderAuto],
    ['a step without -C asks', 'git push', true, folderAuto],
    ['a step in a loop asks', 'for r in a b; do git -C $r push; done', true, folderAuto],
    ['with no switches at all it asks', push('/code/sokmo/app'), true, {}],
  ]
  for (const [name, command, asks, stored] of cases) {
    test(name, { plugins: [witness] }, async ($, on) => {
      const seen = world(on, '/code/sokmo', stored)
      await bash($, command)
      expect(seen.store.get('verdict')).toBe(asks ? 'ask' : 'allow')
    })
  }

  test('with gitStrict off a loose push runs, a force push still asks', { plugins: [witness], options: { gitStrict: false } }, async ($, on) => {
    const seen = world(on, '/code/sokmo/app', folderAuto)
    await bash($, 'git push | cat')
    expect(seen.store.get('verdict')).toBe('pass')
    await bash($, 'git push --force | cat')
    expect(seen.store.get('verdict')).toBe('ask')
  })

  describe('with gitStrict off, in a folder that is no repo', () => {
    const loose = 'cd app && git add -A && git commit -m "x" && git push'
    const inFolder: [string, string, boolean, Record<string, unknown>, boolean?][] = [
      ['a loose command runs on the folder auto', loose, false, folderAuto],
      ['rm joined to a commit runs', "git -C /code/sokmo/app rm a.ts && git -C /code/sokmo/app commit -m 'x'", false, folderAuto],
      ['a force push asks', 'cd app && git push --force', true, folderAuto],
      ['a + refspec asks', 'cd app && git push origin +main', true, folderAuto],
      ['a folder on ask asks', loose, true, { 'git-auto-folders-v1': { '/code/sokmo': ASK } }],
      ['a folder with no switches asks', loose, true, {}],
      ['a repo inside set to ask holds it back', loose, true, { ...folderAuto, 'git-auto-v1': { '/code/sokmo/app': ASK } }],
      ['only the step set to ask is held back', 'cd app && git commit -m "x"', false, { ...folderAuto, 'git-auto-v1': { '/code/sokmo/app': { commit: true, push: false } } }],
      ['a folder inside set to ask holds it back', loose, true, { 'git-auto-folders-v1': { '/code/sokmo': AUTO, '/code/sokmo/sub': ASK } }],
      ['a repo on ask beside the folder does not', loose, false, { ...folderAuto, 'git-auto-v1': { '/code/sokmo-old/app': ASK } }],
      ['a repo git cannot read asks', loose, true, folderAuto, true],
    ]
    for (const [name, command, asks, stored, gitFails] of inFolder) {
      test(name, { plugins: [witness], options: { gitStrict: false } }, async ($, on) => {
        const seen = world(on, '/code/sokmo', stored, gitFails)
        await bash($, command)
        expect(seen.store.get('verdict')).toBe(asks ? 'ask' : 'pass')
      })
    }
  })
})
