import {computed, onMounted, onUnmounted, ref, watchEffect} from 'vue'

export type AppearanceMode = 'system' | 'light' | 'dark'

const storageKey = 'ani-rss-desktop.appearance'

// 沿用主窗口已经保存的设置，遇到缺失或未知值时跟随系统。
function loadAppearance(): AppearanceMode {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // 存储受限时仍可使用系统外观。
  }
  return 'system'
}

// 两个独立 WebView 共用同一偏好，托盘面板每次打开时直接读取当前设置。
export function useAppearance() {
  const appearance = ref(loadAppearance())
  const systemAppearance = window.matchMedia('(prefers-color-scheme: dark)')
  const systemDark = ref(systemAppearance.matches)
  const dark = computed(() => appearance.value === 'system' ? systemDark.value : appearance.value === 'dark')

  // 先更新当前页面，其他已打开的窗口会收到 storage 事件。
  function setAppearance(mode: AppearanceMode) {
    appearance.value = mode
    try {
      localStorage.setItem(storageKey, mode)
    } catch {
      // 存储受限时保留当前窗口的选择。
    }
  }

  // 面板已打开时也能收到主窗口的更改，清空存储后恢复系统模式。
  function syncAppearance(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) {
      appearance.value = loadAppearance()
    }
  }

  function updateSystemAppearance(event: MediaQueryListEvent) {
    systemDark.value = event.matches
  }

  onMounted(() => {
    window.addEventListener('storage', syncAppearance)
    systemAppearance.addEventListener('change', updateSystemAppearance)
  })
  onUnmounted(() => {
    window.removeEventListener('storage', syncAppearance)
    systemAppearance.removeEventListener('change', updateSystemAppearance)
  })

  // 两个入口都用根节点变量绘制主题，主窗口的弹窗也能继承。
  watchEffect(() => {
    document.documentElement.dataset.appearance = dark.value ? 'dark' : 'light'
  })

  return {appearance, dark, setAppearance}
}
