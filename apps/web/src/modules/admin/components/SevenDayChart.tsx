import type { DayCount } from '@/shared/types/admin'

interface SevenDayChartProps {
  data: DayCount[]
}

export function SevenDayChart({ data }: SevenDayChartProps) {
  const max = Math.max(...data.map((d) => d.count), 1)

  function dayLabel(dayStr: string) {
    const [y, m, d] = dayStr.split('-').map(Number)
    return new Date(y, m - 1, d).toLocaleDateString('es-MX', { weekday: 'narrow' })
  }

  function dayNum(dayStr: string) {
    return dayStr.split('-')[2]
  }

  return (
    <div className="flex items-end gap-2" style={{ height: 88 }}>
      {data.map((d, i) => {
        const pct = Math.max((d.count / max) * 100, d.count > 0 ? 8 : 2)
        const isToday = i === data.length - 1
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full">
            <div className="flex-1 flex items-end w-full group">
              <div
                className="w-full rounded-t-lg transition-all duration-300"
                style={{
                  height: `${pct}%`,
                  backgroundColor: isToday ? '#2e5bff' : 'rgba(46,91,255,0.25)',
                }}
                title={`${d.count} eventos`}
              />
            </div>
            <div className="flex flex-col items-center leading-none gap-0.5">
              <span className="text-[9px] font-semibold text-[#77767d] uppercase">{dayLabel(d.day)}</span>
              <span className="text-[8px] text-[#c7c5cd]">{dayNum(d.day)}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
