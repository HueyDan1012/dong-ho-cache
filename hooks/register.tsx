import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

const TTL_MS = 60 * 60 * 1000 // 1 giờ (gói đăng ký)
const WARN_MS = 5 * 60 * 1000 // cam khi còn dưới 5 phút
const TICK_MS = 15 * 1000

const lastAt = atom({ plugin: 'dong-ho-cache', key: 'lastAt' } as const, 0)
const nowMs = atom({ plugin: 'dong-ho-cache', key: 'nowMs' } as const, 0)
const isHidden = atom({ plugin: 'dong-ho-cache', key: 'isHidden' } as const, false)

export const register: Register = on => {
  let timer: { cancel: () => void } | undefined

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'dong-ho-cache',
      description: 'Bật/tắt dải đồng hồ cache phía trên ô nhập prompt',
    })
    timer?.cancel()
    timer = $.clock.every(TICK_MS, async () => {
      await update($, nowMs, () => Date.now())
    })
    return next(e)
  })

  on('command.run', { command: 'dong-ho-cache' }, async $ => {
    const hidden = await update($, isHidden, v => !v)
    return { text: hidden ? 'Đã tắt đồng hồ cache.' : 'Đã bật đồng hồ cache.' }
  })

  // Mỗi yêu cầu của phiên chính (không có agentId) ghi/đọc cache và làm mới hạn.
  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined) {
      const t = await $.clock.now()
      await update($, lastAt, () => t)
      await update($, nowMs, () => t)
    }
    return yield* next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || (await read($, isHidden))) return next(e)

    const { Box, Text } = $.ui.resolve(e)
    const at = await read($, lastAt)
    const now = Math.max(await read($, nowMs), at)

    if (at === 0) {
      return (
        <Box gap="sm">
          <Text dimColor>🌱 Cache đang chờ lượt trò chuyện đầu tiên — gửi một tin để bắt đầu nhé</Text>
        </Box>
      )
    }

    const leftMs = at + TTL_MS - now
    if (leftMs <= 0) {
      return (
        <Box gap="sm">
          <Text dimColor>❄️  Cache đã nguội · lượt tới sẽ nạp lại ngữ cảnh, hơi chậm và tốn hơn một chút</Text>
        </Box>
      )
    }

    const mins = Math.ceil(leftMs / 60000)
    const isWarn = leftMs < WARN_MS
    const color = isWarn ? 'warning' : 'success'
    const pct = Math.max(2, Math.round((leftMs / TTL_MS) * 100))
    const time = mins >= 60 ? '1 giờ' : `${mins} phút`
    const icon = isWarn ? '🔥' : mins > 40 ? '☕' : '🌤️'
    const title = isWarn ? 'Sắp nguội rồi!' : mins > 40 ? 'Cache đang rất ấm' : 'Cache vẫn ấm'
    const hint = isWarn
      ? 'Gửi một tin để giữ ấm thêm 1 giờ'
      : 'Cứ thong thả, chưa cần vội'

    if (e.surface === 'terminal') {
      const cells = 24
      const full = Math.max(1, Math.round((pct / 100) * cells))
      return (
        <Box gap="sm">
          <Text color={color} bold>{icon} {title}</Text>
          <Text color={color}>{'▰'.repeat(full)}</Text>
          <Text dimColor>{'▱'.repeat(cells - full)}</Text>
          <Text color={color} bold>{time}</Text>
          <Text dimColor>· {hint}</Text>
        </Box>
      )
    }

    return (
      <Box
        flexDirection="column"
        gap="xs"
        padding="sm"
        borderStyle="round"
        borderColor={color}
      >
        <Box gap="sm">
          <Text color={color} bold>{icon} {title}</Text>
          <Text bold>còn {time}</Text>
        </Box>
        <Box backgroundColor="promptBorder" height={0.3}>
          <Box backgroundColor={color} width={pct} height={0.3} />
        </Box>
        <Text dimColor>{hint}</Text>
      </Box>
    )
  })
}
