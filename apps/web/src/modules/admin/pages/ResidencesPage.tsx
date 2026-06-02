import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import * as Dialog from '@radix-ui/react-dialog'
import { Plus, Pencil, Trash2, X, Loader2, Check, Home, MapPin } from 'lucide-react'
import { residencesApi } from '@/shared/api/residences'
import type { ResidenceResponse } from '@/shared/types/residence'
import { GlassCard } from '@/shared/components/GlassCard'
import { cn } from '@/shared/lib/utils'

const inputCls =
  'w-full h-12 bg-[#f2f4f6] border border-[#c7c5cd]/60 rounded-2xl px-4 text-[14px] text-[#191c1e] ' +
  'placeholder:text-[#77767d] outline-none focus:border-[#2e5bff] focus:ring-2 focus:ring-[#2e5bff]/15 transition-all'

interface ResidenceForm { street: string; number: string; additional_info: string }

export function ResidencesPage() {
  const [residences, setResidences] = useState<ResidenceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<ResidenceResponse | null>(null)
  const [form, setForm] = useState<ResidenceForm>({ street: '', number: '', additional_info: '' })
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<number | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try { setResidences(await residencesApi.list()) }
    finally { setLoading(false) }
  }

  function openCreate() {
    setEditing(null)
    setForm({ street: '', number: '', additional_info: '' })
    setFormError(null)
    setModalOpen(true)
  }

  function openEdit(r: ResidenceResponse) {
    setEditing(r)
    setForm({ street: r.street, number: r.number, additional_info: r.additional_info ?? '' })
    setFormError(null)
    setModalOpen(true)
  }

  async function save() {
    if (!form.street.trim() || !form.number.trim()) return
    setSaving(true)
    setFormError(null)
    try {
      const body = {
        street: form.street.trim(),
        number: form.number.trim(),
        ...(form.additional_info.trim() ? { additional_info: form.additional_info.trim() } : {}),
      }
      if (editing) {
        const updated = await residencesApi.update(editing.id, body)
        setResidences((prev) => prev.map((r) => (r.id === editing.id ? updated : r)))
      } else {
        const created = await residencesApi.create(body)
        setResidences((prev) => [...prev, created])
      }
      setModalOpen(false)
    } catch (err: unknown) {
      setFormError(
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? 'Error al guardar',
      )
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: number) {
    setDeleting(id)
    try {
      await residencesApi.remove(id)
      setResidences((prev) => prev.filter((r) => r.id !== id))
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? 'No se pudo eliminar'
      alert(msg)
    } finally {
      setDeleting(null)
    }
  }

  const canSave = form.street.trim() && form.number.trim()

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-2xl">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[12px] font-semibold tracking-[0.07em] uppercase text-[#77767d] mb-1">Gestión</p>
          <h1 className="text-[26px] font-semibold tracking-[-0.01em] text-[#010211]">Domicilios</h1>
          <p className="text-[14px] text-[#77767d] mt-0.5">
            {residences.length} domicilio{residences.length !== 1 ? 's' : ''} registrado{residences.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={openCreate}
          className="btn-primary-glow text-white font-semibold text-[13px] h-11 px-5 rounded-2xl flex items-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          Nuevo domicilio
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-6 h-6 border-2 border-[#2e5bff] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : residences.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#eceef0] flex items-center justify-center mx-auto mb-4">
            <Home className="w-6 h-6 text-[#77767d]" strokeWidth={1.5} />
          </div>
          <p className="font-semibold text-[15px] text-[#010211] mb-1">Sin domicilios</p>
          <p className="text-[13px] text-[#77767d] mb-4">No hay domicilios registrados</p>
          <button
            onClick={openCreate}
            className="text-[13px] font-semibold text-[#2e5bff] hover:text-[#0040e0] transition-colors"
          >
            Agregar el primero →
          </button>
        </GlassCard>
      ) : (
        <div className="space-y-2.5">
          {residences.map((r, i) => (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <ResidenceCard
                residence={r}
                deleting={deleting === r.id}
                onEdit={() => openEdit(r)}
                onDelete={() => remove(r.id)}
              />
            </motion.div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Dialog.Root open={modalOpen} onOpenChange={(open) => !open && setModalOpen(false)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50" />
          <Dialog.Content
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-sm px-4 outline-none"
            aria-describedby={undefined}
          >
            <div className="glass-high rounded-[1.75rem] p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <Dialog.Title className="text-[16px] font-semibold text-[#010211]">
                  {editing ? 'Editar domicilio' : 'Nuevo domicilio'}
                </Dialog.Title>
                <button
                  onClick={() => setModalOpen(false)}
                  className="text-[#77767d] hover:text-[#010211] transition-colors p-1.5 rounded-xl hover:bg-[#eceef0]"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Calle *</label>
                  <div className="relative">
                    <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                    <input
                      type="text"
                      value={form.street}
                      onChange={(e) => setForm((f) => ({ ...f, street: e.target.value }))}
                      placeholder="Av. Principal"
                      className={inputCls + ' pl-10'}
                      autoFocus
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Número *</label>
                    <div className="relative">
                      <Home className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                      <input
                        type="text"
                        value={form.number}
                        onChange={(e) => setForm((f) => ({ ...f, number: e.target.value }))}
                        placeholder="123-A"
                        className={inputCls + ' pl-10'}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Info adicional</label>
                    <input
                      type="text"
                      value={form.additional_info}
                      onChange={(e) => setForm((f) => ({ ...f, additional_info: e.target.value }))}
                      placeholder="Depto. B"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>

              {formError && (
                <p className="text-[12px] chip-error rounded-2xl px-3 py-2">{formError}</p>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setModalOpen(false)}
                  className="flex-1 h-12 rounded-2xl border border-[#c7c5cd]/70 text-[#46464c] font-semibold text-[13px] hover:bg-[#eceef0] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={save}
                  disabled={saving || !canSave}
                  className={cn(
                    'flex-1 h-12 rounded-2xl font-semibold text-[13px] flex items-center justify-center gap-2 transition-all',
                    canSave ? 'btn-primary-glow text-white' : 'bg-[#eceef0] text-[#c7c5cd] cursor-not-allowed',
                  )}
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" strokeWidth={2} />}
                  {saving ? 'Guardando…' : 'Guardar'}
                </button>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </motion.div>
  )
}

function ResidenceCard({
  residence, deleting, onEdit, onDelete,
}: {
  residence: ResidenceResponse
  deleting: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <GlassCard className="px-4 py-3.5">
      <div className="flex items-center gap-3.5">
        <div className="w-10 h-10 rounded-[0.75rem] bg-[rgba(46,91,255,0.10)] flex items-center justify-center shrink-0">
          <Home className="w-5 h-5 text-[#2e5bff]" strokeWidth={1.5} />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-semibold text-[#010211] truncate">
            {residence.street} #{residence.number}
          </p>
          {residence.additional_info && (
            <p className="text-[12px] text-[#77767d] mt-0.5">{residence.additional_info}</p>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onEdit}
            className="p-2 text-[#77767d] hover:text-[#010211] hover:bg-[#eceef0] rounded-xl transition-all"
          >
            <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
          <button
            onClick={onDelete}
            disabled={deleting}
            className="p-2 text-[#77767d] hover:text-[#ba1a1a] hover:bg-[rgba(186,26,26,0.08)] rounded-xl transition-all disabled:opacity-50"
          >
            {deleting
              ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
              : <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />}
          </button>
        </div>
      </div>
    </GlassCard>
  )
}
