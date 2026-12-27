import test from 'node:test'
import assert from 'node:assert/strict'
import { compareVersions, satisfiesDshRange } from './dsh-version-range.mjs'

test('semver 优先级：预发布标识符按 semver.org 规则排序', () => {
  const ordered = [
    '1.0.0-alpha',
    '1.0.0-alpha.1',
    '1.0.0-alpha.beta',
    '1.0.0-beta',
    '1.0.0-beta.2',
    '1.0.0-beta.11',
    '1.0.0-rc.1',
    '1.0.0',
  ]
  for (let i = 1; i < ordered.length; i++) {
    assert.equal(compareVersions(ordered[i - 1], ordered[i]), -1, `${ordered[i - 1]} 应小于 ${ordered[i]}`)
  }
})

test('semver 优先级：数字标识符低于字母标识符（0.4.0-0 < 0.4.0-rc.1）', () => {
  assert.equal(compareVersions('0.4.0-0', '0.4.0-rc.1'), -1)
  assert.equal(compareVersions('0.4.0-rc.1', '0.4.0'), -1)
  assert.equal(compareVersions('0.3.0-rc.4', '0.3.0'), -1)
})

test('includePrerelease：放宽上限后的区间接受 0.4.0-rc.1 与 0.3.x', () => {
  const range = '>=0.3.0-rc.4 <0.5.0-0'
  for (const version of ['0.3.0-rc.4', '0.3.0', '0.3.9', '0.4.0-rc.1', '0.4.0']) {
    assert.ok(satisfiesDshRange(range, version), `${range} 应接受 ${version}`)
  }
  for (const version of ['0.2.9', '0.3.0-rc.3', '0.5.0-0', '0.5.0-alpha', '0.5.0']) {
    assert.ok(!satisfiesDshRange(range, version), `${range} 应拒绝 ${version}`)
  }
})

test('旧区间 >=0.3.0-rc.4 <0.4.0-0 拒绝 0.4.0-rc.1（本次故障的复现）', () => {
  assert.ok(!satisfiesDshRange('>=0.3.0-rc.4 <0.4.0-0', '0.4.0-rc.1'))
  assert.ok(satisfiesDshRange('>=0.3.0-rc.4 <0.4.0-0', '0.3.0'))
})

test('空区间与非字符串区间一律拒绝（与 DSH 检查一致）', () => {
  assert.ok(!satisfiesDshRange('', '0.4.0-rc.1'))
  assert.ok(!satisfiesDshRange(undefined, '0.4.0-rc.1'))
})
