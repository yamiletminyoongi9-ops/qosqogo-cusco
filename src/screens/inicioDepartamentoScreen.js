import { ICONOS_AMBIENTE, renderAmbienteBadge } from '../components/ambienteBadge.js';
import { formatSoles, obtenerGaleriaMostrar } from '../models/departamentoModel.js';
import { escucharDepartamento } from '../services/departamentoService.js';

export function renderInicioDepartamentoScreen(container, { onNavigate }) {
  let departamento = null;
  let fotoActivaIdx = 0;

  function render() {
    if (!departamento) {
      container.innerHTML = `
        <div class="w-full px-4 py-10 text-center text-sm text-slate-500">
          Cargando ficha del departamento en Cusco...
        </div>
      `;
      return;
    }

    const galeria = obtenerGaleriaMostrar(departamento);
    if (fotoActivaIdx >= galeria.length) fotoActivaIdx = 0;
    const fotoActual = galeria[fotoActivaIdx] || galeria[0];

    const estadoBadge = departamento.disponible
      ? `<span class="inline-flex items-center gap-1.5 rounded-full bg-[#059669]/15 px-3 py-1 text-xs font-bold text-[#059669] border border-[#059669]/30">
           <span class="h-2 w-2 rounded-full bg-[#059669]"></span> Disponible para reservas
         </span>`
      : `<span class="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700 border border-red-200">
           <span class="h-2 w-2 rounded-full bg-red-600"></span> Temporalmente cerrado
         </span>`;

    container.innerHTML = `
      <section class="w-full px-4 py-4 space-y-4">
        <!-- Tarjeta Principal del Departamento Único en Cusco -->
        <div class="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
          <div class="relative bg-gradient-to-br from-[#1E293B] via-[#283548] to-[#9A3412] p-5 text-white">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-amber-100">
                Propiedad Única Exclusiva · Cusco
              </span>
              <span class="rounded-full bg-[#D97706] px-3 py-1 text-xs font-extrabold text-white shadow-xs">
                ${formatSoles(departamento.precioNoche)} / noche
              </span>
            </div>

            <h1 class="mt-4 font-display text-2xl font-extrabold tracking-tight">
              ${departamento.titulo}
            </h1>
            <p class="mt-1 flex items-center gap-1.5 text-xs text-slate-200">
              <svg class="h-4 w-4 text-[#D97706] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 21s-7-6.2-7-11.5a7 7 0 1 1 14 0C19 14.8 12 21 12 21Z"/>
                <circle cx="12" cy="9.5" r="2.5"/>
              </svg>
              <span>${departamento.ubicacion}</span>
            </p>
            <p class="mt-3 text-xs leading-relaxed text-slate-200/95">
              ${departamento.descripcion}
            </p>
          </div>

          <div class="flex flex-col gap-3 border-t border-slate-100 bg-white px-4 py-4">
            <div class="flex flex-wrap items-center gap-2">
              ${estadoBadge}
              <span class="text-xs text-slate-500">Hasta ${departamento.capacidadMaxima} huéspedes · Uso privado completo</span>
            </div>
            <button
              type="button"
              id="btn-ir-reservar"
              ${!departamento.disponible ? 'disabled' : ''}
              class="w-full rounded-xl bg-[#9A3412] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#7C2D12] active:scale-[0.99] disabled:opacity-50 transition cursor-pointer"
            >
              Reservar ahora
            </button>
          </div>
        </div>

        <!-- Galería Visual de Ambientes -->
        <div class="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h2 class="font-display text-base font-bold text-[#1E293B]">Galería del Departamento</h2>
              <p class="text-[11px] text-slate-500">Conoce cada ambiente antes de tu estadía</p>
            </div>
            <span class="rounded-full bg-[#9A3412]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#9A3412]">
              ${fotoActivaIdx + 1} / ${galeria.length}
            </span>
          </div>

          <div class="relative overflow-hidden rounded-2xl bg-slate-100 border border-slate-200/70">
            <img
              id="galeria-imagen-principal"
              src="${fotoActual.url}"
              alt="${fotoActual.titulo}"
              class="h-52 w-full object-cover"
              onerror="this.onerror=null;this.src='/images/sala-comedor-cocina.jpg';"
            />
            <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3.5 py-2.5">
              <p class="text-xs font-bold text-white">${fotoActual.titulo}</p>
            </div>

            ${
              galeria.length > 1
                ? `
                  <button
                    type="button"
                    id="btn-galeria-prev"
                    aria-label="Foto anterior"
                    class="absolute left-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#1E293B] shadow-md hover:bg-white transition cursor-pointer"
                  >
                    <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4">
                      <path stroke-linecap="round" stroke-linejoin="round" d="m15 19-7-7 7-7"/>
                    </svg>
                  </button>
                  <button
                    type="button"
                    id="btn-galeria-next"
                    aria-label="Siguiente foto"
                    class="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#1E293B] shadow-md hover:bg-white transition cursor-pointer"
                  >
                    <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4">
                      <path stroke-linecap="round" stroke-linejoin="round" d="m9 5 7 7-7 7"/>
                    </svg>
                  </button>
                `
                : ''
            }
          </div>

          <!-- Miniaturas seleccionables -->
          <div class="grid grid-cols-4 gap-2">
            ${galeria
              .map(
                (foto, idx) => `
                <button
                  type="button"
                  data-galeria-idx="${idx}"
                  aria-label="Ver ${foto.titulo}"
                  class="overflow-hidden rounded-xl border-2 transition cursor-pointer ${
                    idx === fotoActivaIdx
                      ? 'border-[#9A3412] ring-2 ring-[#9A3412]/20'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }"
                >
                  <img
                    src="${foto.url}"
                    alt="${foto.titulo}"
                    class="h-14 w-full object-cover"
                    onerror="this.onerror=null;this.src='/images/dormitorios.jpg';"
                  />
                </button>
              `
              )
              .join('')}
          </div>
        </div>

        <!-- Ambientes y Equipamiento (RF-02) -->
        <div>
          <div class="mb-3 flex items-center justify-between">
            <div>
              <h2 class="font-display text-lg font-bold text-[#1E293B]">Ambientes y Equipamiento</h2>
              <p class="text-xs text-slate-500">Todo el departamento reservado exclusivamente para tu grupo</p>
            </div>
            <span class="rounded-full bg-[#1E293B]/8 px-2.5 py-1 text-[11px] font-semibold text-[#1E293B] shrink-0">
              6 comodidades
            </span>
          </div>

          <div class="grid grid-cols-1 gap-3">
            ${renderAmbienteBadge({
              icono: ICONOS_AMBIENTE.camaGrande,
              titulo: 'Habitación Principal Grande',
              detalle: departamento.habitacionGrande,
              activo: true,
              destacado: true,
            })}
            ${renderAmbienteBadge({
              icono: ICONOS_AMBIENTE.camaPequena,
              titulo: 'Habitación Secundaria Pequeña',
              detalle: departamento.habitacionPequena,
              activo: true,
            })}
            ${renderAmbienteBadge({
              icono: ICONOS_AMBIENTE.ducha,
              titulo: '1 Baño con Ducha Caliente',
              detalle: 'Baño completo privado con terma y agua caliente las 24 horas para el clima de Cusco.',
              activo: departamento.banoDuchaCaliente,
            })}
            ${renderAmbienteBadge({
              icono: ICONOS_AMBIENTE.sala,
              titulo: 'Sala-Comedor-Cocina Integrada',
              detalle: departamento.areaSocialIntegrada,
              activo: true,
              destacado: true,
            })}
            ${renderAmbienteBadge({
              icono: ICONOS_AMBIENTE.tv,
              titulo: 'Televisor Grande (Smart TV)',
              detalle: 'Pantalla de gran formato en la sala integrada con acceso a plataformas de streaming.',
              activo: departamento.tvGrande,
            })}
            ${renderAmbienteBadge({
              icono: ICONOS_AMBIENTE.wifi,
              titulo: 'Wi-Fi de Alta Velocidad',
              detalle: 'Internet fibra óptica estable ideal para videollamadas, trabajo remoto y turismo.',
              activo: departamento.wifiVeloz,
            })}
          </div>
        </div>

        <!-- Reglas de Estadía y Resumen de Tarifa -->
        <div class="grid grid-cols-1 gap-4">
          <div class="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <h3 class="font-display text-sm font-bold text-[#1E293B] flex items-center gap-2">
              <span class="h-2 w-2 rounded-full bg-[#9A3412]"></span>
              Reglas de Estadía
            </h3>
            <ul class="mt-3 space-y-2">
              ${departamento.reglasEstadia
                .map(
                  (regla) => `
                  <li class="flex items-start gap-2 text-xs text-slate-600">
                    <svg class="h-4 w-4 shrink-0 text-[#059669] mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="m5 13 4 4L19 7"/>
                    </svg>
                    <span>${regla}</span>
                  </li>
                `
                )
                .join('')}
            </ul>
          </div>

          <div class="rounded-2xl border border-[#D97706]/30 bg-gradient-to-br from-amber-50/60 to-white p-4 shadow-xs flex flex-col justify-between">
            <div>
              <h3 class="font-display text-sm font-bold text-[#1E293B]">Tarifa Transparente en Soles</h3>
              <p class="mt-1 text-xs text-slate-600">
                Al reservar este departamento único en Cusco bloqueas fechas completas para evitar cualquier cruce con otros huéspedes.
              </p>
              <div class="mt-3 flex items-baseline gap-2">
                <span class="font-display text-2xl font-extrabold text-[#9A3412]">${formatSoles(departamento.precioNoche)}</span>
                <span class="text-xs font-medium text-slate-500">por noche (tarifa base)</span>
              </div>
            </div>
            <div class="mt-4 flex gap-2">
              <button
                type="button"
                id="btn-cta-fechas"
                ${!departamento.disponible ? 'disabled' : ''}
                class="flex-1 rounded-xl bg-[#1E293B] px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer"
              >
                Elegir fechas y servicios
              </button>
              <button
                type="button"
                id="btn-cta-mis-reservas"
                class="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-[#1E293B] hover:bg-slate-50 transition cursor-pointer"
              >
                Mis reservas
              </button>
            </div>
          </div>
        </div>
      </section>
    `;

    container.querySelector('#btn-ir-reservar')?.addEventListener('click', () => onNavigate('reservar'));
    container.querySelector('#btn-cta-fechas')?.addEventListener('click', () => onNavigate('reservar'));
    container
      .querySelector('#btn-cta-mis-reservas')
      ?.addEventListener('click', () => onNavigate('mis-reservas'));

    container.querySelector('#btn-galeria-prev')?.addEventListener('click', () => {
      fotoActivaIdx = (fotoActivaIdx - 1 + galeria.length) % galeria.length;
      render();
    });

    container.querySelector('#btn-galeria-next')?.addEventListener('click', () => {
      fotoActivaIdx = (fotoActivaIdx + 1) % galeria.length;
      render();
    });

    container.querySelectorAll('[data-galeria-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        fotoActivaIdx = Number(btn.getAttribute('data-galeria-idx'));
        render();
      });
    });
  }

  const unsub = escucharDepartamento((data) => {
    departamento = data;
    render();
  });

  return () => {
    unsub();
  };
}
