import { formatSoles } from '../models/departamentoModel.js';

export function renderConfirmacionScreen(container, { reserva, onNavigate }) {
  if (!reserva) {
    container.innerHTML = `
      <section class="mx-auto max-w-md px-4 py-10 text-center">
        <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 class="font-display text-lg font-bold text-[#1E293B]">No hay una reserva reciente</h1>
          <p class="mt-1.5 text-xs text-slate-500">
            Puedes iniciar una nueva reserva o revisar tu historial en Mis Reservas.
          </p>
          <div class="mt-4 flex gap-2 justify-center">
            <button type="button" id="btn-conf-reservar" class="rounded-xl bg-[#9A3412] px-4 py-2 text-xs font-bold text-white cursor-pointer">
              Ir a Reservar
            </button>
            <button type="button" id="btn-conf-mis" class="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-[#1E293B] cursor-pointer">
              Mis Reservas
            </button>
          </div>
        </div>
      </section>
    `;
    container.querySelector('#btn-conf-reservar')?.addEventListener('click', () => onNavigate('reservar'));
    container.querySelector('#btn-conf-mis')?.addEventListener('click', () => onNavigate('mis-reservas'));
    return () => {};
  }

  container.innerHTML = `
    <section class="w-full px-4 py-5">
      <div class="overflow-hidden rounded-3xl border border-[#059669]/30 bg-white shadow-sm">
        <div class="bg-[#059669] px-6 py-6 text-center text-white">
          <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
            <svg class="h-7 w-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="m5 13 4 4L19 7" />
            </svg>
          </div>
          <h1 class="mt-3 font-display text-xl font-extrabold">¡Reserva Registrada con Éxito!</h1>
          <p class="mt-1 text-xs text-emerald-50">
            Tu solicitud ha sido guardada para el departamento privado QOSQOGO en Cusco.
          </p>
        </div>

        <div class="p-5 sm:p-6 space-y-4">
          <div class="flex items-center justify-between rounded-2xl bg-[#F8FAFC] border border-slate-200 px-4 py-3">
            <div>
              <p class="text-[11px] font-medium text-slate-500">Código de confirmación</p>
              <p class="font-display text-base font-extrabold tracking-wide text-[#9A3412]">${reserva.id}</p>
            </div>
            <span class="rounded-full bg-[#D97706]/15 border border-[#D97706]/30 px-3 py-1 text-xs font-bold text-[#D97706]">
              ${reserva.estado}
            </span>
          </div>

          <div class="space-y-2.5 text-xs border-t border-slate-100 pt-3">
            <div class="flex justify-between gap-2">
              <span class="text-slate-500">Huésped titular</span>
              <span class="font-semibold text-[#1E293B] text-right">${reserva.nombreCliente}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-slate-500">Alojamiento</span>
              <span class="font-semibold text-[#1E293B] text-right">Departamento Privado Cusco (2 hab.)</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-slate-500">Check-in</span>
              <span class="font-semibold text-[#1E293B]">${reserva.checkIn} (desde 14:00)</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-slate-500">Check-out</span>
              <span class="font-semibold text-[#1E293B]">${reserva.checkOut} (hasta 11:00)</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-slate-500">Estadía y huéspedes</span>
              <span class="font-semibold text-[#1E293B]">${reserva.noches} noche(s) · ${reserva.huespedes} huésped(es)</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-slate-500">Servicio adicional</span>
              <span class="font-semibold text-[#1E293B] text-right">${reserva.servicioExtra}</span>
            </div>
            <div class="flex items-center justify-between border-t border-slate-200 pt-3">
              <span class="text-sm font-bold text-[#1E293B]">Monto Total en Soles</span>
              <span class="font-display text-xl font-extrabold text-[#9A3412]">${formatSoles(reserva.totalSoles)}</span>
            </div>
          </div>

          <div class="rounded-2xl bg-amber-50/70 border border-[#D97706]/25 p-3.5 text-[11px] text-slate-700 leading-relaxed">
            La administradora revisará tu reserva para pasarla a estado <strong>Confirmada</strong>. Puedes seguir el estado en tiempo real desde <strong>Mis Reservas</strong>.
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              id="btn-ver-mis-reservas"
              class="rounded-xl bg-[#1E293B] py-3 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer"
            >
              Ver Mis Reservas
            </button>
            <button
              type="button"
              id="btn-volver-departamento"
              class="rounded-xl border border-slate-200 bg-white py-3 text-xs font-bold text-[#1E293B] hover:bg-slate-50 transition cursor-pointer"
            >
              Volver al Departamento
            </button>
          </div>
        </div>
      </div>
    </section>
  `;

  container.querySelector('#btn-ver-mis-reservas')?.addEventListener('click', () => onNavigate('mis-reservas'));
  container.querySelector('#btn-volver-departamento')?.addEventListener('click', () => onNavigate('inicio'));

  return () => {};
}
