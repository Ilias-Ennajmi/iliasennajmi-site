// "Share my week": a picture drawn on a canvas, sent through the Android share sheet or downloaded in a browser.
import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { addDays, goalProgress, weekStart } from './plan.ts'
import { currentStreak, recap, today, type State } from './store.ts'
import { lookSrc } from './ui.tsx'

export async function shareWeek(s: State) {
  const from = weekStart(today()), r = recap(s, from, addDays(from, 6))
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 }), g = c.getContext('2d')!
  g.fillStyle = '#111210'; g.fillRect(0, 0, 1080, 1350)
  const img = new Image(); img.src = lookSrc(s.outfit); await img.decode()
  g.save(); g.beginPath(); g.arc(540, 250, 170, 0, 7); g.clip(); g.drawImage(img, 370, 80, 340, 340); g.restore()
  g.textAlign = 'center'; g.fillStyle = '#ece7da'; g.font = '700 64px "Space Grotesk Variable", sans-serif'
  g.fillText(s.profile.name ? `${s.profile.name}’s week` : 'My week', 540, 520)
  const stats: [string, string][] = [[`${Math.floor(r.focusMin / 60)}h ${r.focusMin % 60}m`, 'focused'], [`${r.done}/${r.planned}`, 'plan done'], [String(currentStreak(s)), 'day streak']]
  stats.forEach(([big, small], i) => {
    const x = 200 + i * 340
    g.fillStyle = s.accent; g.font = '700 72px "Space Grotesk Variable", sans-serif'; g.fillText(big, x, 660)
    g.fillStyle = '#a29d8f'; g.font = '32px "Space Grotesk Variable", sans-serif'; g.fillText(small, x, 710)
  })
  g.textAlign = 'left'
  s.goals.filter(x => !x.archived).slice(0, 4).forEach((goal, i) => {
    const p = goalProgress(goal, s.blocks, today()), y = 830 + i * 120
    g.fillStyle = '#ece7da'; g.font = '600 40px "Space Grotesk Variable", sans-serif'; g.fillText(goal.name.slice(0, 28), 100, y)
    g.fillStyle = '#2a2d28'; g.fillRect(100, y + 22, 880, 18)
    g.fillStyle = goal.color ?? s.accent; g.fillRect(100, y + 22, 880 * Math.min(1, p.done / Math.max(1, p.total)), 18)
  })
  const name = `stride-week-${from}.png`, url = c.toDataURL('image/png')
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({ path: name, data: url.split(',')[1], directory: Directory.Cache })
    await Share.share({ title: 'My week', url: uri })
  } else Object.assign(document.createElement('a'), { href: url, download: name }).click()
}
