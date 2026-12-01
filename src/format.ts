// 将字节数格式化为易读的大小，下载进度与速率共用同一规则。
export function formatBytes(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB']
    let value = Math.max(0, bytes)
    let unit = 0
    while (value >= 1024 && unit < units.length - 1) {
        value /= 1024
        unit++
    }
    return `${unit === 0 ? value : value.toFixed(1)} ${units[unit]}`
}

// 生成下载进度说明，例如「42.5 MB / 186.2 MB · 3.2 MB/s」，尚无数据时返回空字符串。
export function formatTransfer(received: number, total: number, speed: number): string {
    if (!total) return ''
    const parts = [`${formatBytes(received)} / ${formatBytes(total)}`]
    if (speed > 0) parts.push(`${formatBytes(speed)}/s`)
    return parts.join(' · ')
}
