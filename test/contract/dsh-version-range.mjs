// 镜像 DSH 的 engines.dsh 检查：semver.satisfies(version, range, { includePrerelease: true })。
// 只覆盖空格分隔的比较器区间（>=、>、<=、<、=），即本插件清单使用的形式。
// includePrerelease 意味着预发布版按普通优先级参与比较，不做同元组限制。

function parse(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(String(version).trim())
  if (!match) throw new Error(`invalid version: ${version}`)
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    pre: match[4] ? match[4].split('.') : [],
  }
}

function comparePre(a, b) {
  if (a.length === 0 && b.length === 0) return 0
  if (a.length === 0) return 1
  if (b.length === 0) return -1
  const len = Math.max(a.length, b.length)
  for (let i = 0; i < len; i++) {
    const x = a[i]
    const y = b[i]
    if (x === undefined) return -1
    if (y === undefined) return 1
    const xn = /^\d+$/.test(x)
    const yn = /^\d+$/.test(y)
    if (xn && yn) {
      const d = Number(x) - Number(y)
      if (d !== 0) return d < 0 ? -1 : 1
    } else if (xn) {
      return -1
    } else if (yn) {
      return 1
    } else if (x !== y) {
      return x < y ? -1 : 1
    }
  }
  return 0
}

export function compareVersions(a, b) {
  const va = parse(a)
  const vb = parse(b)
  for (const key of ['major', 'minor', 'patch']) {
    if (va[key] !== vb[key]) return va[key] < vb[key] ? -1 : 1
  }
  return comparePre(va.pre, vb.pre)
}

export function satisfiesDshRange(range, version) {
  if (typeof range !== 'string' || range.trim() === '') return false
  for (const comparator of range.trim().split(/\s+/)) {
    const match = /^(>=|<=|>|<|=)?(.+)$/.exec(comparator)
    if (!match) return false
    const op = match[1] ?? '='
    const c = compareVersions(version, match[2])
    const ok = op === '>=' ? c >= 0
      : op === '<=' ? c <= 0
      : op === '>' ? c > 0
      : op === '<' ? c < 0
      : c === 0
    if (!ok) return false
  }
  return true
}
