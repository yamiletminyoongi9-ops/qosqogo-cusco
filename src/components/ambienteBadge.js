/**
 * Componente visual para mostrar cada ambiente o equipamiento del departamento único en Cusco.
 * @param {{ icono: string, titulo: string, detalle: string, activo?: boolean, destacado?: boolean }} props
 */
export function renderAmbienteBadge({ icono, titulo, detalle, activo = true, destacado = false }) {
  const badgeColor = activo
    ? 'bg-[#059669]/10 text-[#059669] border-[#059669]/20'
    : 'bg-slate-100 text-slate-500 border-slate-200';
  const cardBorder = destacado
    ? 'border-[#D97706]/40 bg-gradient-to-br from-white to-amber-50/40'
    : 'border-slate-200/80 bg-white';

  return `
    <div class="rounded-2xl border ${cardBorder} p-3.5 shadow-xs transition hover:shadow-sm">
      <div class="flex items-start gap-3">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#9A3412]/10 text-[#9A3412]">
          ${icono}
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-[#1E293B] leading-snug">${titulo}</h3>
            <span class="inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${badgeColor}">
              ${activo ? 'Incluido' : 'Consultar'}
            </span>
          </div>
          <p class="mt-1 text-xs text-slate-600 leading-relaxed">${detalle}</p>
        </div>
      </div>
    </div>
  `;
}

export const ICONOS_AMBIENTE = {
  camaGrande: `<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M3 7v11m0-4h18m0 4v-6a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3m4-3V7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2"/></svg>`,
  camaPequena: `<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M4 8v10m0-4h16m0 4v-5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2m3-3V8a1.5 1.5 0 0 1 1.5-1.5h5A1.5 1.5 0 0 1 15 8v2"/></svg>`,
  ducha: `<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M7 4a3 3 0 0 1 6 0v2m-3 0v2m-4 4h8a4 4 0 0 0-8 0Zm1 4v2m3-2v3m3-3v2"/></svg>`,
  sala: `<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3m-16 0a2 2 0 0 0-2 2v3h20v-3a2 2 0 0 0-2-2m-16 0h16m-14 5v2m12-2v2"/></svg>`,
  tv: `<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><rect x="2" y="5" width="20" height="13" rx="2"/><path stroke-linecap="round" stroke-linejoin="round" d="M8 21h8m-4-3v3"/></svg>`,
  wifi: `<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/></svg>`,
};
