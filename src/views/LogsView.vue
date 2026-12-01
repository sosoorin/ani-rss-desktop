<script setup lang="ts">
import {computed, nextTick, onActivated, onDeactivated, ref, watch} from 'vue'
import {useDesktopState} from '../desktopState'
import {Desktop} from '../mygo'

const {act, notify} = useDesktopState()
const logQuery = ref<string | null>('')
const logs = ref('')
const logPanel = ref<HTMLElement>()
// 开启自动滚动时跟随新输出；用户向上翻阅时自动暂停。
const follow = ref(false)
const wrap = ref(false)
const refreshing = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
let loading = false
let failed = false

const filteredLines = computed(() => {
  if (!logs.value) return []
  const lines = logs.value.split('\n')
  const query = (logQuery.value ?? '').trim().toLowerCase()
  return query ? lines.filter(line => line.toLowerCase().includes(query)) : lines
})
const filteredLogs = computed(() => filteredLines.value.join('\n'))

// 滚动到最后一行，等待新内容渲染完成后再计算高度。
async function scrollToBottom() {
  await nextTick()
  const panel = logPanel.value
  if (panel) panel.scrollTop = panel.scrollHeight
}

// 开启跟随时若用户向上翻阅，自动取消跟随。
function onScroll() {
  const panel = logPanel.value
  if (follow.value && panel && panel.scrollHeight - panel.scrollTop - panel.clientHeight >= 24) {
    follow.value = false
  }
}

// 开启跟随时立即回到底部。
function toggleFollow() {
  follow.value = !follow.value
  if (follow.value) void scrollToBottom()
}

// 读取最近输出。内容未变化时不触发重绘；单次失败只提示一次并继续轮询。
async function refreshLogs(manual = false) {
  if (loading) return
  loading = true
  if (manual) refreshing.value = true
  try {
    const next = await Desktop.getLogs()
    if (next !== logs.value) logs.value = next
    failed = false
  } catch (error) {
    if (!failed || manual) notify(error instanceof Error ? error.message : String(error))
    failed = true
  } finally {
    loading = false
    refreshing.value = false
  }
}

// 手动刷新同时确保自动轮询处于运行状态。
function manualRefresh() {
  if (timer === undefined) timer = setInterval(refreshLogs, 800)
  void refreshLogs(true)
}

// 只清空桌面端缓存的输出，数据目录中的日志文件保持不变。
function clearLogs() {
  return act(async () => {
    await Desktop.clearLogs()
    logs.value = ''
  })
}

// 内容或筛选变化后，跟随模式下保持在最后一行。
watch(filteredLines, () => {
  if (follow.value) void scrollToBottom()
})

// 打开日志页时立即刷新并回到底部，离开时停止轮询。
onActivated(() => {
  timer = setInterval(refreshLogs, 800)
  void refreshLogs().then(scrollToBottom)
})
onDeactivated(() => {
  clearInterval(timer)
  timer = undefined
})
</script>

<template>
  <div class="page-content">
    <header class="page-header"><h1>日志</h1></header>
    <section class="panel">
      <div class="log-controls">
        <v-text-field v-model="logQuery" label="搜索日志" prepend-inner-icon="mdi-magnify" clearable hide-details
                      density="compact" variant="outlined"/>
        <div class="log-tools">
          <v-btn icon="mdi-refresh" variant="text" size="small" title="立即刷新" aria-label="立即刷新日志"
                 :loading="refreshing" @click="manualRefresh"/>
          <v-btn icon="mdi-arrow-collapse-down" size="small" :variant="follow ? 'tonal' : 'text'"
                 :color="follow ? 'primary' : undefined" :title="follow ? '自动滚动：开' : '自动滚动：关'"
                 :aria-pressed="follow" aria-label="自动滚动到最新日志" @click="toggleFollow"/>
          <v-btn icon="mdi-wrap" size="small" :variant="wrap ? 'tonal' : 'text'" :color="wrap ? 'primary' : undefined"
                 :title="wrap ? '自动换行：开' : '自动换行：关'" :aria-pressed="wrap" aria-label="自动换行"
                 @click="wrap = !wrap"/>
          <v-btn icon="mdi-delete-sweep-outline" variant="text" size="small" :disabled="!logs"
                 title="清空当前输出（不影响日志文件）" aria-label="清空当前输出" @click="clearLogs"/>
        </div>
        <v-btn variant="tonal" prepend-icon="mdi-content-copy" :disabled="!filteredLogs"
               @click="act(() => Desktop.copyText(filteredLogs), '日志已复制')">复制
        </v-btn>
        <v-btn variant="text" prepend-icon="mdi-folder-open-outline" @click="act(Desktop.openLogDirectory)">
          打开目录
        </v-btn>
      </div>
      <!-- 按行独立渲染，避免 macOS WKWebView 中 <pre> 单文本节点追加内容时局部漏绘。 -->
      <div ref="logPanel" class="log-panel" :class="{ wrap }" role="log" @scroll.passive="onScroll">
        <template v-if="filteredLines.length">
          <div v-for="(line, index) in filteredLines" :key="index" class="log-line">{{ line || ' ' }}</div>
        </template>
        <div v-else class="log-line">{{ logQuery ? '未找到匹配的日志。' : '暂无进程输出。' }}</div>
      </div>
    </section>
  </div>
</template>
