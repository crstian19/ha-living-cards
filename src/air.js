// European Air Quality Index bands for PM2.5, as [translation key, colour].
export function airQuality(pm) {
  if (typeof pm !== 'number' || Number.isNaN(pm)) return ['no_data', '158,158,158'];
  if (pm <= 5) return ['q_very_good', '40,180,99'];
  if (pm <= 15) return ['q_good', '124,179,66'];
  if (pm <= 50) return ['q_medium', '214,140,0'];
  if (pm <= 90) return ['q_poor', '245,124,0'];
  return pm <= 140 ? ['q_very_poor', '229,57,53'] : ['q_extremely_poor', '142,36,170'];
}
