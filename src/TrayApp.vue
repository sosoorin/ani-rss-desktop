<script setup lang="ts">
import {computed} from 'vue'
import {useAppearance} from './appearance'
import {Desktop} from './mygo'
import {provideDesktopState} from './desktopState'
import brand from './brand.png'

const appearanceModes = {
  system: {label: '跟随系统', icon: 'mdi-monitor', next: 'light'},
  light: {label: '浅色', icon: 'mdi-weather-sunny', next: 'dark'},
  dark: {label: '深色', icon: 'mdi-weather-night', next: 'system'},
} as const

const {appearance, setAppearance} = useAppearance()
const appearanceOption = computed(() => appearanceModes[appearance.value])
const {status, busy, working, notification, desktopVersion, progress, transfer, updateAvailable, latestVersion, act, cancelDownload} = provideDesktopState()
const labels: Record<string, string> = {
  stopped: '已停止', starting: '正在启动', running: '运行中', stopping: '正在停止', failed: '启动失败',
}
const stateLabel = computed(() => status.value ? labels[status.value.state] ?? '状态未知' : '正在连接')
const isRunning = computed(() => status.value?.state === 'running')
const canStart = computed(() => !working.value && ['stopped', 'failed'].includes(status.value?.state ?? ''))
const canRestart = computed(() => !working.value && status.value?.state === 'running')
const canStop = computed(() => !working.value && ['starting', 'running'].includes(status.value?.state ?? ''))
const canOpenWeb = computed(() => canRestart.value && Boolean(status.value?.url))
</script>

<template>
  <main class="tray-panel" :class="status?.state" aria-label="ani-rss 快捷面板">
    <header class="tray-header">
      <img class="tray-logo" :src="brand" width="28" height="28" alt=""/>
      <div class="tray-title">
        <strong>ani-rss</strong>
        <span v-if="status?.version" class="version-tag">v{{ status.version }}</span>
      </div>
      <div class="header-actions">
        <button
            class="icon-btn"
            :title="`主题 · ${appearanceOption.label}`"
            :aria-label="`切换主题，当前为${appearanceOption.label}`"
            @click="setAppearance(appearanceOption.next)">
          <i class="mdi" :class="appearanceOption.icon" aria-hidden="true"/>
        </button>
      </div>
    </header>

    <section class="service-card" :class="status?.state" aria-label="服务状态">
      <div class="service-meta">
        <span class="status-pill" :class="status?.state" role="status">
          <span class="status-dot"/>
          {{ stateLabel }}
        </span>
        <span class="service-url" :title="status?.url || ''">
          {{ isRunning && status?.url ? status.url.replace(/^https?:\/\//, '') : '本地订阅服务' }}
        </span>
      </div>

      <div class="service-actions" aria-label="服务操作">
        <button
            v-if="isRunning"
            class="primary-action is-web"
            :disabled="!canOpenWeb"
            @click="act(() => Desktop.openWeb('ui'))">
          <i class="mdi mdi-web" aria-hidden="true"/>
          <span>打开 Web UI</span>
          <i class="mdi mdi-arrow-top-right trailing-icon" aria-hidden="true"/>
        </button>
        <button
            v-else
            class="primary-action is-start"
            :disabled="!canStart"
            @click="act(Desktop.start)">
          <i class="mdi mdi-play" aria-hidden="true"/>
          <span>{{ status?.state === 'starting' ? '正在启动…' : status?.state === 'stopping' ? '正在停止…' : '启动服务' }}</span>
        </button>

        <button
            class="secondary-action is-restart"
            title="重启服务"
            aria-label="重启服务"
            :disabled="!canRestart"
            @click="act(Desktop.restart)">
          <i class="mdi mdi-restart" aria-hidden="true"/>
        </button>
        <button
            class="secondary-action is-stop"
            title="停止服务"
            aria-label="停止服务"
            :disabled="!canStop"
            @click="act(Desktop.stop)">
          <i class="mdi mdi-stop" aria-hidden="true"/>
        </button>
      </div>
    </section>

    <div v-if="status?.operation" class="tray-progress" role="status">
      <div class="tray-progress-head">
        <span class="tray-progress-title">{{ status.operation }}</span>
        <span class="tray-progress-detail">
          <span v-if="transfer">{{ transfer }}</span>
          <span v-if="progress !== undefined">{{ Math.round(progress) }}%</span>
          <button v-if="status.cancelable" class="cancel-button" @click="cancelDownload">取消</button>
        </span>
      </div>
      <div class="progress-track">
        <div
            class="progress-fill"
            :class="{ indeterminate: progress === undefined }"
            :style="progress !== undefined ? { width: `${Math.min(100, Math.max(0, progress))}%` } : undefined"/>
      </div>
    </div>

    <p v-if="notification.open" class="tray-message" role="alert">{{ notification.message }}</p>
    <p v-else-if="status?.message" class="tray-message" role="alert">{{ status.message }}</p>

    <div class="menu-divider" aria-hidden="true"/>

    <nav class="menu-list" aria-label="桌面端操作">
      <button class="menu-row" @click="act(Desktop.showMainWindow)">
        <i class="mdi mdi-view-dashboard-outline row-icon" aria-hidden="true"/>
        <span class="row-label">主窗口</span>
        <i class="mdi mdi-chevron-right row-chevron" aria-hidden="true"/>
      </button>
      <button v-if="updateAvailable" class="menu-row is-update" @click="act(Desktop.showMainWindow)">
        <i class="mdi mdi-package-up row-icon" aria-hidden="true"/>
        <span class="row-label">更新至 v{{ latestVersion }}</span>
        <span class="update-pill">新版本</span>
      </button>
      <button class="menu-row" :disabled="working" @click="act(Desktop.checkDesktopUpdate)">
        <i class="mdi mdi-update row-icon" aria-hidden="true"/>
        <span class="row-label">检查更新</span>
        <span v-if="desktopVersion" class="row-hint">v{{ desktopVersion }}</span>
      </button>
    </nav>

    <div class="menu-divider" aria-hidden="true"/>

    <footer class="tray-footer">
      <span class="footer-status">{{ busy ? '正在处理…' : 'ani-rss-desktop' }}</span>
      <button class="quit-row" @click="act(Desktop.quitDesktop)">
        <i class="mdi mdi-power" aria-hidden="true"/>
        <span>退出</span>
      </button>
    </footer>
  </main>
</template>
