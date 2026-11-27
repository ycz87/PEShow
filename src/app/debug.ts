// 开发调试：把渲染器、翻页函数等挂到 window.__pdvl 上，便于在控制台或后台标签页里手动推进动画。只在开发模式生效
declare global {
  interface Window {
    __pdvl?: Record<string, unknown>
  }
}

export function exposeDebug(patch: Record<string, unknown>) {
  if (!import.meta.env.DEV) return
  window.__pdvl = { ...window.__pdvl, ...patch }
}

/** 卸载时去掉调试引用：只有它还指向这个对象时才去掉（同名的新舞台可能已经挂上去了） */
export function dropDebug(key: string, value: unknown) {
  const d = window.__pdvl
  if (d && d[key] === value) delete d[key]
}
