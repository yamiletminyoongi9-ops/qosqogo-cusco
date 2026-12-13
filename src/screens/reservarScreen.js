import { formatSoles } from '../models/departamentoModel.js';
import {
  calcularNoches,
  calcularTotalSoles,
  obtenerFechaHoyISO,
  SERVICIOS_EXTRAS,
  validarFormularioReserva,
} from '../models/reservaModel.js';
import { escucharDepartamento } from '../services/departamentoService.js';
import { crearReserva, escucharRangosOcupados } from '../services/reservasService.js';

export function renderReservarScreen(container, { usuario, onReservaCreada, onNavigate }) {
  let departamento = null;
  let rangosOcupados = [];
  let checkIn = '';
  let checkOut = '';
  let huespedes = 2;
  let servicioExtraId = 'ninguno';
  let errorMsg = '';
  let enviando = false;

  function render() {
    if (!departamento) {
      container.innerHTML = `
        <div class="w-full px-4 py-10 text-center text-sm text-slate-500">
          Cargando disponibilidad del departamento...
        </div>
      `;
      return;
    }

    const hoy = obtenerFechaHoyISO();
    const noches = calcularNoches(checkIn, checkOut);
    const calculo = calcularTotalSoles({
      noches: Math.max(0, noches),
      precioNoche: departamento.precioNoche,
      servicioExtraId,
    });

    container.innerHTML = `
      <section class="w-full px-4 py-4 space-y-4">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h1 class="font-display text-xl font-extrabold text-[#1E293B]">
              Reservar Estadía en Cusco
            </h1>
            <p class="text-xs text-slate-500">
              Propiedad única · Tarifa: <strong class="text-[#9A3412]">${formatSoles(departamento.precioNoche)} / noche</strong>
            </p>
          </div>
          <button
            type="button"
            id="btn-volver-inicio"
            class="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1E293B] hover:bg-slate-50 transition cursor-pointer"
          >
            Ver ficha
          </button>
        </div>

        ${
          !departamento.disponible
            ? `
              <div class="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
                El departamento se encuentra temporalmente cerrado para nuevas reservas por la administradora.
              </div>
            `
            : ''
        }

        <div class="space-y-4">
          <!-- Formulario de Reserva (RF-03) -->
          <form id="form-reserva" class="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm" novalidate>
            ${
              errorMsg
                ? `
                  <div role="alert" class="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    ${errorMsg}
                  </div>
                `
                : ''
            }

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label for="res-checkin" class="block text-xs font-semibold text-[#1E293B] mb-1">
                  Fecha de Check-in
                </label>
                <input
                  id="res-checkin"
                  type="date"
                  min="${hoy}"
                  value="${checkIn}"
                  class="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#1E293B] outline-none focus:border-[#9A3412] focus:bg-white focus:ring-2 focus:ring-[#9A3412]/15"
                />
              </div>

              <div>
                <label for="res-checkout" class="block text-xs font-semibold text-[#1E293B] mb-1">
                  Fecha de Check-out
                </label>
                <input
                  id="res-checkout"
                  type="date"
                  min="${checkIn || hoy}"
                  value="${checkOut}"
                  class="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#1E293B] outline-none focus:border-[#9A3412] focus:bg-white focus:ring-2 focus:ring-[#9A3412]/15"
                />
              </div>
            </div>

            <div>
              <label for="res-huespedes" class="block text-xs font-semibold text-[#1E293B] mb-1">
                Cantidad de huéspedes (máximo ${departamento.capacidadMaxima} personas · 2 habitaciones)
              </label>
              <select
                id="res-huespedes"
                class="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#1E293B] outline-none focus:border-[#9A3412] focus:bg-white focus:ring-2 focus:ring-[#9A3412]/15"
              >
                ${[1, 2, 3, 4]
                  .map(
                    (n) =>
                      `<option value="${n}" ${Number(huespedes) === n ? 'selected' : ''}>${n} ${
                        n === 1 ? 'huésped' : 'huéspedes'
                      }</option>`
                  )
                  .join('')}
              </select>
            </div>

            <div>
              <span class="block text-xs font-semibold text-[#1E293B] mb-2">
                Servicio adicional opcional
              </span>
              <div class="space-y-2">
                ${SERVICIOS_EXTRAS.map((serv) => {
                  const selected = serv.id === servicioExtraId;
                  const precioTxt =
                    serv.precio === 0
                      ? 'Incluido'
                      : `+${formatSoles(serv.precio)}${serv.porNoche ? ' / noche' : ' único'}`;
                  return `
                    <label
                      class="flex items-start justify-between gap-3 rounded-2xl border p-3 cursor-pointer transition ${
                        selected
                          ? 'border-[#9A3412] bg-[#9A3412]/5'
                          : 'border-slate-200 bg-[#F8FAFC] hover:bg-white'
                      }"
                    >
                      <div class="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="servicioExtra"
                          value="${serv.id}"
                          ${selected ? 'checked' : ''}
                          class="mt-0.5 accent-[#9A3412]"
                        />
                        <div>
                          <p class="text-xs font-bold text-[#1E293B]">${serv.nombre}</p>
                          <p class="text-[11px] text-slate-500">${serv.descripcion}</p>
                        </div>
                      </div>
                      <span class="shrink-0 text-xs font-bold ${
                        serv.precio === 0 ? 'text-[#059669]' : 'text-[#9A3412]'
                      }">
                        ${precioTxt}
                      </span>
                    </label>
                  `;
                }).join('')}
              </div>
            </div>

            <button
              type="submit"
              ${enviando || !departamento.disponible ? 'disabled' : ''}
              class="w-full rounded-xl bg-[#9A3412] py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#7C2D12] active:scale-[0.99] disabled:opacity-50 transition cursor-pointer"
            >
              ${enviando ? 'Registrando reserva...' : 'Confirmar y Guardar Reserva'}
            </button>
          </form>

          <!-- Resumen en tiempo real en Soles (S/) y fechas ocupadas -->
          <div class="space-y-4">
            <div class="rounded-3xl border border-[#D97706]/30 bg-white p-5 shadow-sm">
              <h2 class="font-display text-base font-bold text-[#1E293B]">Resumen de Pago en Soles</h2>
              <p class="text-[11px] text-slate-500 mt-0.5">Cálculo automático según noches y servicio</p>

              <div class="mt-4 space-y-2.5 border-t border-slate-100 pt-3 text-xs">
                <div class="flex items-center justify-between">
                  <span class="text-slate-600">Noches seleccionadas</span>
                  <span class="font-bold text-[#1E293B]">${noches > 0 ? noches : 0}</span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-slate-600">Alojamiento (${formatSoles(departamento.precioNoche)} × ${Math.max(0, noches)})</span>
                  <span class="font-semibold text-[#1E293B]">${formatSoles(calculo.subtotalAlojamiento)}</span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-slate-600">Servicio adicional (${calculo.servicioNombre})</span>
                  <span class="font-semibold text-[#1E293B]">${formatSoles(calculo.costoServicio)}</span>
                </div>
                <div class="flex items-center justify-between border-t border-slate-200 pt-3">
                  <span class="text-sm font-extrabold text-[#1E293B]">Total a pagar</span>
                  <span class="font-display text-xl font-extrabold text-[#9A3412]">${formatSoles(calculo.totalSoles)}</span>
                </div>
              </div>
            </div>

            <div class="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <h3 class="font-display text-sm font-bold text-[#1E293B]">Fechas actualmente ocupadas o bloqueadas</h3>
              <p class="text-[11px] text-slate-500 mt-0.5">
                Al ser una propiedad única, estas fechas no pueden superponerse:
              </p>
              ${
                rangosOcupados.length === 0
                  ? `<p class="mt-3 text-xs font-medium text-[#059669]">Todas las fechas próximas están libres.</p>`
                  : `
                    <ul class="mt-3 space-y-1.5">
                      ${rangosOcupados
                        .map(
                          (r) => `
                          <li class="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                            <span class="font-medium text-[#1E293B]">${r.checkIn} → ${r.checkOut}</span>
                            <span class="rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              r.origen === 'bloqueo'
                                ? 'bg-amber-100 text-[#9A3412]'
                                : 'bg-slate-200 text-slate-700'
                            }">
                              ${r.origen === 'bloqueo' ? 'Bloqueada' : 'Reservada'}
                            </span>
                          </li>
                        `
                        )
                        .join('')}
                    </ul>
                  `
              }
            </div>
          </div>
        </div>
      </section>
    `;

    container.querySelector('#btn-volver-inicio')?.addEventListener('click', () => onNavigate('inicio'));

    container.querySelector('#res-checkin')?.addEventListener('change', (e) => {
      checkIn = e.target.value;
      errorMsg = '';
      render();
    });

    container.querySelector('#res-checkout')?.addEventListener('change', (e) => {
      checkOut = e.target.value;
      errorMsg = '';
      render();
    });

    container.querySelector('#res-huespedes')?.addEventListener('change', (e) => {
      huespedes = Number(e.target.value);
      errorMsg = '';
    });

    container.querySelectorAll('input[name="servicioExtra"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        servicioExtraId = e.target.value;
        errorMsg = '';
        render();
      });
    });

    container.querySelector('#form-reserva')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (enviando) return;

      const validacion = validarFormularioReserva({
        checkIn,
        checkOut,
        huespedes,
        disponible: departamento.disponible,
        capacidadMaxima: departamento.capacidadMaxima,
        rangosOcupados,
      });

      if (!validacion.valido) {
        errorMsg = validacion.error;
        render();
        return;
      }

      enviando = true;
      errorMsg = '';
      render();

      try {
        const nueva = await crearReserva(
          { checkIn, checkOut, huespedes, servicioExtraId },
          usuario
        );
        onReservaCreada(nueva);
      } catch (err) {
        errorMsg = err.message || 'Ocurrió un error al guardar tu reserva.';
        enviando = false;
        render();
      }
    });
  }

  const unsubDepto = escucharDepartamento((data) => {
    departamento = data;
    render();
  });

  const unsubOcupados = escucharRangosOcupados(usuario, (rangos) => {
    rangosOcupados = rangos;
    render();
  });

  return () => {
    unsubDepto();
    unsubOcupados();
  };
}
