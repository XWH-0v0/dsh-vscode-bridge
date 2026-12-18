import test from 'node:test'
import assert from 'node:assert/strict'
import { apply as applyPlugin } from '../../bundle/index.js'

function volatileValue(initial) {
  let value = initial
  return {
    get: () => value,
    set: (next) => { value = next },
  }
}

function createContext() {
  const active = new Map()
  const listeners = new Map()
  let guard

  const ctx = {
    logger: console,
    tools: {
      register(definition) {
        active.set(definition.name, definition)
        return () => {
          if (active.get(definition.name) === definition) active.delete(definition.name)
        }
      },
      guard(callback) {
        guard = callback
        return () => { guard = undefined }
      },
    },
    systemPrompt: {
      section: () => () => undefined,
      context: () => () => undefined,
    },
    workingDirectory: { get: () => 'C:\\ws' },
    on(event, listener) {
      listeners.set(event, [...(listeners.get(event) ?? []), listener])
      return () => undefined
    },
  }

  return {
    ctx,
    active,
    emit(event, payload) {
      for (const listener of listeners.get(event) ?? []) listener(payload)
    },
    checkGuard(execution) {
      return guard(execution)
    },
  }
}

function configWith(preferVscodeForCode) {
  return {
    preferVscodeForCode,
    autoOpenWindow: volatileValue(true),
    defaultSave: volatileValue(true),
    bridgeDir: '',
    requestTimeoutMs: 15_000,
  }
}

test('0.3.0 的 volatile 配置为 never 时不注册 vscode_* 工具', () => {
  const context = createContext()
  applyPlugin(context.ctx, configWith(volatileValue('never')))
  assert.equal(context.active.size, 0)
})

test('volatile 配置切换时同步工具可见性，并让 guard 读取最新值', () => {
  const context = createContext()
  const preferVscodeForCode = volatileValue('ask')
  applyPlugin(context.ctx, configWith(preferVscodeForCode))
  assert.equal(context.active.size, 8)
  assert.equal(context.checkGuard({ name: 'vscode_status' }), undefined)

  preferVscodeForCode.set('never')
  context.emit('loader/volatile-update', [['preferVscodeForCode']])
  assert.equal(context.active.size, 0)
  assert.match(context.checkGuard({ name: 'vscode_status' }), /never/)

  preferVscodeForCode.set('always')
  context.emit('loader/volatile-update', [['preferVscodeForCode']])
  assert.equal(context.active.size, 8)
  assert.equal(context.checkGuard({ name: 'vscode_status' }), undefined)
})
