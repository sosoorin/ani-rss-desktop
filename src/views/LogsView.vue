<script setup lang="ts">
import {computed, nextTick, onActivated, onDeactivated, ref, watch} from 'vue'
import {useDesktopState} from '../desktopState'
import {Desktop} from '../mygo'

const {act, notify} = useDesktopState()
const logQuery = ref<string | null>('')
const logs = ref('')
const logPanel = ref<HTMLElement>()
// 位于底部时跟随新输出；用户向上翻阅时暂停，回到底部后自动恢复。
const follow = ref(true)
const wrap = ref(false)
const refreshing = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
let loading = false
let failed = false

const filteredLogs = computed(() => {
  const query = (logQuery.value ?? '').trim().toLowerCase()
  return query ? logs.value.split('\n').filter(line => line.toLowerCase().includes(query)).join('\n') : logs.value
})

// 滚动到最后一行，等待新内容渲染完成后再计算高度。
async function scrollToBottom() {
  await nextTick()
  const panel = logPanel.value
  if (panel) panel.scrollTop = panel.scrollHeight
}

// 用户滚动时判断是否仍停留在底部附近，决定后续是否自动跟随。
function onScroll() {
  const panel = logPanel.value
  if (panel) follow.value = panel.scrollHeight - panel.scrollTop - panel.clientHeight < 24
}

// 开启跟随时立即回到底部。
function toggleFollow() {
  follow.value = !follow.value
  if (follow.value) void scrollToBottom()
}

// 读取最近输出。单次失败只提示一次并继续轮询，恢复后自动清除失败状态。
async function refreshLogs(manual = false) {
  if (loading) return
  loading = true
  if (manual) refreshing.value = true
  try {
    logs.value = await Desktop.getLogs()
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
    follow.value = true
  })
}

// 内容或筛选变化后，跟随模式下保持在最后一行。
watch(filteredLogs, () => {
  if (follow.value) void scrollToBottom()
})

// 打开日志页时立即刷新并回到底部，离开时停止轮询。
onActivated(() => {
  follow.value = true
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
          打开日志目录
        </v-btn>
      </div>
      <pre ref="logPanel" class="log-panel" :class="{ wrap }" @scroll.passive="onScroll">{{
          filteredLogs || (logQuery ? '未找到匹配的日志。' : '暂无进程输出。')
        }}</pre>
    </section>
  </div>
</template>
