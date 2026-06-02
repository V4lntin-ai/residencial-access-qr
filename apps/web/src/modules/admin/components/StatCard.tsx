import { GlassCard } from '@/shared/components/GlassCard'

interface StatCardProps {
  label: string
  value: number | string
  icon: React.ElementType
  accent: string
  sub?: string
  onClick?: () => void
}

export function StatCard({ label, value, icon: Icon, accent, sub, onClick }: StatCardProps) {
  return (
    <GlassCard hover={!!onClick} onClick={onClick} className="p-5">
      <div className="flex items-start justify-between mb-3">
        <div
          className="w-10 h-10 rounded-[0.75rem] flex items-center justify-center"
          style={{ backgroundColor: `${accent}18` }}
        >
          <Icon className="w-5 h-5" style={{ color: accent }} strokeWidth={1.5} />
        </div>
      </div>
      <p className="text-[36px] font-semibold tracking-[-0.02em] text-[#010211] leading-none">{value}</p>
      <p className="text-[12px] font-semibold text-[#77767d] mt-1.5 uppercase tracking-[0.04em] leading-tight">{label}</p>
      {sub && <p className="text-[11px] text-[#77767d] mt-0.5">{sub}</p>}
    </GlassCard>
  )
}
