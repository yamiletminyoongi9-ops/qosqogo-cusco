import { formatSoles } from '../models/departamentoModel.js';
import { escucharReservasUsuario } from '../services/reservasService.js';

function badgeEstado(estado) {
  switch (estado) {
    case 'Confirmada':
      return 'bg-[#059669]/12 text-[#059669] border-[#059669]/25';
    case 'Cancelada':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'Activa':
      return 'bg-[#9A3412]/12 text-[#9A3412] border-[#9A3412]/25';
    case 'Completada':
      return 'bg-slate-100 text-slate-600 border-slate-200';
    default:
      return 'bg-[#D97706]/15 text-[#D97706] border-[#D97706]/30';
  }
}

export function renderMisReservasScreen(container, { usuario, onNavigate }) {
  let reservas = null;

  function render() {
    if (reservas === null) {
      container.innerHTML = `
        <div class="w-full px-4 py-10 text-center text-sm text-slate-500">
          Cargando tus reservas en Cusco...
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <section class="w-full px-4 py-4 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 class="font-display text-xl font-extrabold text-[#1E293B]">
              Mi Estadía y Mis Reservas
            </h1>
            <p class="text-xs text-slate-500">
              Historial exclusivo de <strong>${usuario.nombre}</strong>
            </p>
          </div>
          <button
            type="button"
            id="btn-nueva-reserva"
            class="rounded-xl bg-[#9A3412] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#7C2D12] transition cursor-pointer"
          >
            + Nueva Reserva
          </button>
        </div>

        ${
          reservas.length === 0
            ? `
              <div class="rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-xs">
                <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#9A3412]/10 text-[#9A3412]">
                  <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="4" width="18" height="18" rx="2"/>
                    <path stroke-linecap="round" stroke-linejoin="round" d="M16 2v4M8 2v4M3 10h18"/>
                  </svg>
                </div>
                <h2 class="mt-3 font-display text-base font-bold text-[#1E293B]">Aún no tienes reservas registradas</h2>
                <p class="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  Elige tus fechas de estadía para disfrutar del departamento privado completo en Cusco.
                </p>
                <button
                  type="button"
                  id="btn-empty-reservar"
                  class="mt-4 rounded-xl bg-[#9A3412] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#7C2D12] transition cursor-pointer"
                >
                  Reservar ahora
                </button>
              </div>
            `
            : `
              <div class="grid grid-cols-1 gap-3.5">
                ${reservas
                  .map(
                    (res) => `
                    <article class="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between gap-4">
                      <div>
                        <div class="flex items-start justify-between gap-2">
                          <div>
                            <p class="text-[11px] font-medium text-slate-400">Código de confirmación</p>
                            <h2 class="font-display text-base font-extrabold text-[#9A3412]">${res.id}</h2>
                          </div>
                          <span class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badgeEstado(res.estado)}">
                            ${res.estado}
                          </span>
                        </div>

                        <div class="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-[#F8FAFC] p-3 text-xs">
                          <div>
                            <span class="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Check-in</span>
                            <span class="font-bold text-[#1E293B]">${res.checkIn}</span>
                            <span class="block text-[10px] text-slate-500">Desde 14:00 h</span>
                          </div>
                          <div>
                            <span class="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Check-out</span>
                            <span class="font-bold text-[#1E293B]">${res.checkOut}</span>
                            <span class="block text-[10px] text-slate-500">Hasta 11:00 h</span>
                          </div>
                        </div>

                        <div class="mt-3 space-y-1.5 text-xs text-slate-600">
                          <div class="flex justify-between">
                            <span>Estadía:</span>
                            <strong class="text-[#1E293B]">${res.noches} noche(s) · ${res.huespedes} huésped(es)</strong>
                          </div>
                          <div class="flex justify-between gap-2">
                            <span>Servicio extra:</span>
                            <strong class="text-[#1E293B] text-right">${res.servicioExtra}</strong>
                          </div>
                        </div>
                      </div>

                      <div class="flex items-center justify-between border-t border-slate-100 pt-3">
                        <span class="text-xs font-semibold text-slate-500">Total en Soles</span>
                        <span class="font-display text-lg font-extrabold text-[#1E293B]">${formatSoles(res.totalSoles)}</span>
                      </div>
                    </article>
                  `
                  )
                  .join('')}
              </div>
            `
        }
      </section>
    `;

    container.querySelector('#btn-nueva-reserva')?.addEventListener('click', () => onNavigate('reservar'));
    container.querySelector('#btn-empty-reservar')?.addEventListener('click', () => onNavigate('reservar'));
  }

  const unsub = escucharReservasUsuario(usuario?.uid, (lista) => {
    reservas = lista;
    render();
  });

  return () => {
    unsub();
  };
}
