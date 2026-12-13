import { formatSoles, GALERIA_RESPALDO } from '../models/departamentoModel.js';
import { ESTADOS_RESERVA, obtenerFechaHoyISO } from '../models/reservaModel.js';
import { cerrarSesion, iniciarSesionCorreo } from '../services/authService.js';
import {
  actualizarTarifaYDisponibilidad,
  agregarFechaBloqueada,
  agregarFotoGaleria,
  eliminarFechaBloqueada,
  eliminarFotoGaleria,
  escucharDepartamento,
  inicializarDepartamentoSiFalta,
} from '../services/departamentoService.js';
import { isFirebaseConfigured } from '../services/firebaseConfig.js';
import {
  actualizarEstadoReserva,
  escucharTodasLasReservas,
} from '../services/reservasService.js';

function renderAdminLoginView(container, { onAdminLoginSuccess, onAccesoDenegado }) {
  let cargando = false;
  let errorMsg = '';

  function render() {
    container.innerHTML = `
      <section class="w-full px-4 py-5">
        <div class="overflow-hidden rounded-3xl bg-gradient-to-br from-[#1E293B] to-[#9A3412] p-6 text-white shadow-lg">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-[#D97706]/25 px-3 py-1 text-[11px] font-bold text-amber-100">
            Ruta Independiente · /admin
          </span>
          <h1 class="mt-3 font-display text-2xl font-extrabold tracking-tight">
            Acceso Exclusivo Administradora
          </h1>
          <p class="mt-1.5 text-xs leading-relaxed text-slate-200">
            Inicia sesión con tu cuenta de administradora autorizada en Cloud Firestore (<code>rol === "admin"</code>) para gestionar reservas y tarifas en S/.
          </p>
        </div>

        <div class="mt-5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          ${
            errorMsg
              ? `
                <div role="alert" class="mb-4 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  ${errorMsg}
                </div>
              `
              : ''
          }

          <form id="form-admin-login" class="space-y-4" novalidate>
            <div>
              <label for="admin-login-correo" class="block text-xs font-semibold text-[#1E293B] mb-1">
                Correo de administradora
              </label>
              <input
                id="admin-login-correo"
                type="email"
                required
                autocomplete="email"
                placeholder="admin@qosqogo.pe"
                class="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#1E293B] outline-none focus:border-[#9A3412] focus:bg-white focus:ring-2 focus:ring-[#9A3412]/15"
              />
            </div>

            <div>
              <label for="admin-login-clave" class="block text-xs font-semibold text-[#1E293B] mb-1">
                Contraseña
              </label>
              <input
                id="admin-login-clave"
                type="password"
                required
                autocomplete="current-password"
                placeholder="••••••••"
                class="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#1E293B] outline-none focus:border-[#9A3412] focus:bg-white focus:ring-2 focus:ring-[#9A3412]/15"
              />
            </div>

            <button
              type="submit"
              ${cargando ? 'disabled' : ''}
              class="w-full rounded-xl bg-[#1E293B] py-3 text-sm font-bold text-white shadow-sm hover:bg-slate-800 active:scale-[0.99] disabled:opacity-60 transition cursor-pointer"
            >
              ${cargando ? 'Verificando permisos...' : 'Ingresar al Panel de Administradora'}
            </button>
          </form>

          ${
            !isFirebaseConfigured
              ? `
                <div class="mt-5 rounded-2xl border border-[#D97706]/30 bg-amber-50/70 p-3.5 text-xs text-[#1E293B]">
                  <p class="font-bold text-[#9A3412]">Modo Local Demo (/admin)</p>
                  <p class="mt-1 text-[11px] text-slate-600">
                    Credencial local con <code>rol: "admin"</code>: <code>admin@qosqogo.pe</code> / <code>AdminQosqo2026!</code>
                  </p>
                  <button
                    type="button"
                    id="btn-autocompletar-admin"
                    class="mt-2 rounded-lg border border-[#D97706]/40 bg-white px-3 py-1.5 text-[11px] font-bold text-[#9A3412] hover:bg-amber-50 transition cursor-pointer"
                  >
                    Autocompletar cuenta administradora
                  </button>
                </div>
              `
              : ''
          }
        </div>
      </section>
    `;

    container.querySelector('#btn-autocompletar-admin')?.addEventListener('click', () => {
      const correoInput = container.querySelector('#admin-login-correo');
      const claveInput = container.querySelector('#admin-login-clave');
      if (correoInput) correoInput.value = 'admin@qosqogo.pe';
      if (claveInput) claveInput.value = 'AdminQosqo2026!';
    });

    container.querySelector('#form-admin-login')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (cargando) return;
      errorMsg = '';

      const correo = container.querySelector('#admin-login-correo')?.value || '';
      const clave = container.querySelector('#admin-login-clave')?.value || '';

      cargando = true;
      render();

      try {
        const user = await iniciarSesionCorreo(correo, clave);
        if (!user || user.rol !== 'admin') {
          await cerrarSesion();
          onAccesoDenegado('Acceso restringido solo para la administradora');
          return;
        }
        onAdminLoginSuccess(user);
      } catch (err) {
        errorMsg = err.message || 'No se pudo verificar la cuenta de administradora.';
        cargando = false;
        render();
      }
    });
  }

  render();
  return () => {};
}

export function renderAdminPanelScreen(
  container,
  { usuario, onAdminLoginSuccess, onAccesoDenegado }
) {
  if (!usuario) {
    return renderAdminLoginView(container, { onAdminLoginSuccess, onAccesoDenegado });
  }

  if (usuario.rol !== 'admin') {
    cerrarSesion().finally(() => {
      onAccesoDenegado('Acceso restringido solo para la administradora');
    });
    return () => {};
  }

  let departamento = null;
  let reservas = [];
  let filtroEstado = 'Todas';
  let feedbackMsg = '';
  let feedbackError = '';

  function render() {
    if (!departamento) {
      container.innerHTML = `
        <div class="w-full px-4 py-10 text-center text-sm text-slate-500">
          Cargando panel exclusivo de administradora...
        </div>
      `;
      return;
    }

    const hoy = obtenerFechaHoyISO();
    const pendientes = reservas.filter((r) => r.estado === 'Pendiente').length;
    const confirmadas = reservas.filter(
      (r) => r.estado === 'Confirmada' || r.estado === 'Activa'
    ).length;
    const totalIngresos = reservas
      .filter((r) => r.estado !== 'Cancelada')
      .reduce((acc, r) => acc + Number(r.totalSoles || 0), 0);

    const reservasFiltradas =
      filtroEstado === 'Todas'
        ? reservas
        : reservas.filter((r) => r.estado === filtroEstado);

    const fotosPersonalizadas = departamento.galeriaFotos || [];

    container.innerHTML = `
      <section class="w-full px-4 py-4 space-y-4">
        <!-- Encabezado Admin -->
        <div class="rounded-3xl bg-gradient-to-r from-[#1E293B] to-[#9A3412] p-5 text-white shadow-sm">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-[#D97706]/25 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
            Ventana Exclusiva (/admin) · rol === "admin"
          </span>
          <h1 class="mt-2 font-display text-xl font-extrabold">
            Panel de Administradora QOSQOGO
          </h1>
          <p class="text-xs text-slate-200 mt-0.5">
            Edita tarifa en S/, descripción, galería de fotos, fechas bloqueadas y reservas.
          </p>
        </div>

        ${
          feedbackMsg
            ? `<div class="rounded-2xl border border-[#059669]/30 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-[#059669]">${feedbackMsg}</div>`
            : ''
        }
        ${
          feedbackError
            ? `<div class="rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">${feedbackError}</div>`
            : ''
        }

        <!-- Métricas rápidas -->
        <div class="grid grid-cols-2 gap-3">
          <div class="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
            <p class="text-[11px] text-slate-500">Total Reservas</p>
            <p class="mt-1 font-display text-xl font-extrabold text-[#1E293B]">${reservas.length}</p>
          </div>
          <div class="rounded-2xl border border-[#D97706]/30 bg-white p-3.5 shadow-xs">
            <p class="text-[11px] text-slate-500">Pendientes</p>
            <p class="mt-1 font-display text-xl font-extrabold text-[#D97706]">${pendientes}</p>
          </div>
          <div class="rounded-2xl border border-[#059669]/30 bg-white p-3.5 shadow-xs">
            <p class="text-[11px] text-slate-500">Confirmadas / Activas</p>
            <p class="mt-1 font-display text-xl font-extrabold text-[#059669]">${confirmadas}</p>
          </div>
          <div class="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
            <p class="text-[11px] text-slate-500">Ingresos Activos</p>
            <p class="mt-1 font-display text-lg font-extrabold text-[#9A3412]">${formatSoles(totalIngresos)}</p>
          </div>
        </div>

        <!-- Editar Tarifa, Descripción y Disponibilidad -->
        <form id="form-admin-depto" class="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3.5">
          <h2 class="font-display text-base font-bold text-[#1E293B]">
            Tarifa, Descripción y Disponibilidad
          </h2>

          <div>
            <label for="admin-precio" class="block text-xs font-semibold text-[#1E293B] mb-1">
              Tarifa por noche (S/)
            </label>
            <input
              id="admin-precio"
              type="number"
              min="30"
              step="5"
              value="${departamento.precioNoche}"
              class="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-bold text-[#1E293B] outline-none focus:border-[#9A3412] focus:bg-white"
            />
          </div>

          <div>
            <label for="admin-descripcion" class="block text-xs font-semibold text-[#1E293B] mb-1">
              Descripción del alojamiento en Cusco
            </label>
            <textarea
              id="admin-descripcion"
              rows="3"
              class="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs leading-relaxed text-[#1E293B] outline-none focus:border-[#9A3412] focus:bg-white"
            >${departamento.descripcion}</textarea>
          </div>

          <label class="flex items-center justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-3 cursor-pointer">
            <div>
              <span class="block text-xs font-bold text-[#1E293B]">Departamento abierto a reservas</span>
              <span class="block text-[11px] text-slate-500">Desactiva si el inmueble está en mantenimiento</span>
            </div>
            <input
              id="admin-disponible"
              type="checkbox"
              ${departamento.disponible ? 'checked' : ''}
              class="h-4 w-4 accent-[#059669]"
            />
          </label>

          <button
            type="submit"
            class="w-full rounded-xl bg-[#1E293B] py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer"
          >
            Guardar Cambios del Departamento
          </button>
        </form>

        <!-- Gestión de Galería de Fotos en Firestore -->
        <div class="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3.5">
          <div>
            <h2 class="font-display text-base font-bold text-[#1E293B]">
              Galería de Fotos (Firestore)
            </h2>
            <p class="text-[11px] text-slate-500 mt-0.5">
              ${
                fotosPersonalizadas.length > 0
                  ? 'Mostrando tus URLs personalizadas guardadas en Cloud Firestore.'
                  : `Sin URLs personalizadas aún: mostrando ${GALERIA_RESPALDO.length} fotos locales de respaldo.`
              }
            </p>
          </div>

          <form id="form-admin-foto" class="space-y-2.5">
            <div>
              <label for="foto-url" class="block text-[11px] font-semibold text-slate-600 mb-1">URL de la imagen</label>
              <input
                id="foto-url"
                type="url"
                required
                placeholder="https://... o /images/dormitorios.jpg"
                class="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#1E293B] outline-none focus:border-[#9A3412] focus:bg-white"
              />
            </div>
            <div class="flex gap-2">
              <input
                id="foto-titulo"
                type="text"
                placeholder="Título (ej. Dormitorio Principal)"
                class="flex-1 min-w-0 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#1E293B] outline-none focus:border-[#9A3412] focus:bg-white"
              />
              <button
                type="submit"
                class="shrink-0 rounded-xl bg-[#9A3412] px-4 py-2 text-xs font-bold text-white hover:bg-[#7C2D12] transition cursor-pointer"
              >
                Agregar Foto
              </button>
            </div>
          </form>

          <div class="border-t border-slate-100 pt-2.5">
            ${
              fotosPersonalizadas.length === 0
                ? `<p class="text-[11px] text-slate-400">Agrega al menos una URL arriba para reemplazar la galería local de respaldo.</p>`
                : `
                  <ul class="space-y-2 max-h-64 overflow-y-auto">
                    ${fotosPersonalizadas
                      .map(
                        (foto, idx) => `
                        <li class="flex items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-2">
                          <div class="flex items-center gap-2.5 min-w-0">
                            <img
                              src="${foto.url}"
                              alt="${foto.titulo}"
                              class="h-11 w-14 shrink-0 rounded-xl object-cover border border-slate-200"
                              onerror="this.onerror=null;this.src='/images/sala-comedor-cocina.jpg';"
                            />
                            <div class="min-w-0">
                              <p class="text-xs font-bold text-[#1E293B] truncate">${foto.titulo}</p>
                              <p class="text-[10px] text-slate-500 truncate">${foto.url}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            data-eliminar-foto="${idx}"
                            class="shrink-0 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            Eliminar
                          </button>
                        </li>
                      `
                      )
                      .join('')}
                  </ul>
                `
            }
          </div>
        </div>

        <!-- Bloquear Fechas No Disponibles -->
        <div class="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3.5">
          <h2 class="font-display text-base font-bold text-[#1E293B]">
            Bloquear Fechas No Disponibles
          </h2>
          <form id="form-admin-bloqueo" class="space-y-2.5">
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label for="blq-inicio" class="block text-[11px] font-semibold text-slate-600 mb-1">Desde</label>
                <input id="blq-inicio" type="date" min="${hoy}" class="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs outline-none focus:border-[#9A3412]" />
              </div>
              <div>
                <label for="blq-fin" class="block text-[11px] font-semibold text-slate-600 mb-1">Hasta</label>
                <input id="blq-fin" type="date" min="${hoy}" class="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs outline-none focus:border-[#9A3412]" />
              </div>
            </div>
            <div class="flex gap-2">
              <input
                id="blq-motivo"
                type="text"
                placeholder="Motivo (ej. Mantenimiento / Uso propio)"
                class="flex-1 min-w-0 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs outline-none focus:border-[#9A3412]"
              />
              <button
                type="submit"
                class="shrink-0 rounded-xl bg-[#9A3412] px-4 py-2 text-xs font-bold text-white hover:bg-[#7C2D12] transition cursor-pointer"
              >
                Bloquear
              </button>
            </div>
          </form>

          <div class="border-t border-slate-100 pt-2.5">
            ${
              departamento.fechasBloqueadas.length === 0
                ? `<p class="text-[11px] text-slate-400">No hay bloqueos manuales activos.</p>`
                : `
                  <ul class="space-y-1.5 max-h-36 overflow-y-auto">
                    ${departamento.fechasBloqueadas
                      .map(
                        (b) => `
                        <li class="flex items-center justify-between gap-2 rounded-xl bg-amber-50/70 px-3 py-2 text-xs">
                          <div class="min-w-0">
                            <span class="font-bold text-[#1E293B]">${b.checkIn} → ${b.checkOut}</span>
                            <span class="block text-[10px] text-slate-500 truncate">${b.motivo}</span>
                          </div>
                          <button
                            type="button"
                            data-eliminar-bloqueo="${b.id}"
                            class="shrink-0 rounded-lg bg-white border border-slate-200 px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            Quitar
                          </button>
                        </li>
                      `
                      )
                      .join('')}
                  </ul>
                `
            }
          </div>
        </div>

        <!-- Gestión Global de Reservas (RF-05) -->
        <div class="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-4">
          <div class="space-y-2.5">
            <h2 class="font-display text-base font-bold text-[#1E293B]">
              Todas las Reservas de Clientes
            </h2>
            <div class="flex flex-wrap gap-1.5">
              ${['Todas', ...ESTADOS_RESERVA]
                .map(
                  (est) => `
                  <button
                    type="button"
                    data-filtro-estado="${est}"
                    class="rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                      filtroEstado === est
                        ? 'bg-[#9A3412] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }"
                  >
                    ${est}
                  </button>
                `
                )
                .join('')}
            </div>
          </div>

          ${
            reservasFiltradas.length === 0
              ? `<p class="py-6 text-center text-xs text-slate-500">No hay reservas en la categoría "${filtroEstado}".</p>`
              : `
                <div class="space-y-3">
                  ${reservasFiltradas
                    .map(
                      (res) => `
                      <div class="rounded-2xl border border-slate-200/90 bg-[#F8FAFC] p-3.5 space-y-2.5">
                        <div class="space-y-1 min-w-0">
                          <div class="flex flex-wrap items-center gap-1.5">
                            <span class="font-display text-sm font-extrabold text-[#9A3412]">${res.id}</span>
                            <span class="text-xs font-bold text-[#1E293B]">${res.nombreCliente}</span>
                          </div>
                          <p class="text-[11px] text-slate-500 break-all">${res.correoCliente}</p>
                          <p class="text-xs text-slate-600">
                            <strong>${res.checkIn}</strong> al <strong>${res.checkOut}</strong> · ${res.noches} noche(s) · ${res.huespedes} huésped(es)
                          </p>
                          <p class="text-[11px] text-slate-500">
                            Extra: ${res.servicioExtra} · Total: <strong class="text-[#1E293B]">${formatSoles(res.totalSoles)}</strong>
                          </p>
                        </div>

                        <div class="flex items-center justify-between border-t border-slate-200/70 pt-2">
                          <label class="text-[11px] font-semibold text-slate-500">Estado:</label>
                          <select
                            data-estado-reserva="${res.id}"
                            class="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[#1E293B] outline-none focus:border-[#9A3412]"
                          >
                            ${ESTADOS_RESERVA.map(
                              (est) =>
                                `<option value="${est}" ${res.estado === est ? 'selected' : ''}>${est}</option>`
                            ).join('')}
                          </select>
                        </div>
                      </div>
                    `
                    )
                    .join('')}
                </div>
              `
          }
        </div>
      </section>
    `;

    container.querySelector('#form-admin-depto')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      feedbackMsg = '';
      feedbackError = '';
      const precioNoche = Number(container.querySelector('#admin-precio')?.value);
      const descripcion = container.querySelector('#admin-descripcion')?.value || '';
      const disponible = Boolean(container.querySelector('#admin-disponible')?.checked);
      try {
        await actualizarTarifaYDisponibilidad({ precioNoche, descripcion, disponible }, usuario);
        feedbackMsg = `Tarifa (${formatSoles(precioNoche)}), descripción y disponibilidad actualizadas en Firestore.`;
        render();
      } catch (err) {
        feedbackError = err.message;
        render();
      }
    });

    container.querySelector('#form-admin-foto')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      feedbackMsg = '';
      feedbackError = '';
      const url = container.querySelector('#foto-url')?.value || '';
      const titulo = container.querySelector('#foto-titulo')?.value || '';
      try {
        await agregarFotoGaleria({ url, titulo }, usuario);
        feedbackMsg = 'Foto agregada a la galería del departamento en Firestore.';
        render();
      } catch (err) {
        feedbackError = err.message;
        render();
      }
    });

    container.querySelectorAll('[data-eliminar-foto]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        feedbackMsg = '';
        feedbackError = '';
        try {
          await eliminarFotoGaleria(Number(btn.getAttribute('data-eliminar-foto')), usuario);
          feedbackMsg = 'Foto eliminada de la galería.';
          render();
        } catch (err) {
          feedbackError = err.message;
          render();
        }
      });
    });

    container.querySelector('#form-admin-bloqueo')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      feedbackMsg = '';
      feedbackError = '';
      const checkIn = container.querySelector('#blq-inicio')?.value || '';
      const checkOut = container.querySelector('#blq-fin')?.value || '';
      const motivo = container.querySelector('#blq-motivo')?.value || '';
      try {
        await agregarFechaBloqueada({ checkIn, checkOut, motivo }, usuario);
        feedbackMsg = `Fechas bloqueadas (${checkIn} al ${checkOut}).`;
        render();
      } catch (err) {
        feedbackError = err.message;
        render();
      }
    });

    container.querySelectorAll('[data-eliminar-bloqueo]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        feedbackMsg = '';
        feedbackError = '';
        try {
          await eliminarFechaBloqueada(btn.getAttribute('data-eliminar-bloqueo'), usuario);
          feedbackMsg = 'Bloqueo de fechas eliminado.';
          render();
        } catch (err) {
          feedbackError = err.message;
          render();
        }
      });
    });

    container.querySelectorAll('[data-filtro-estado]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filtroEstado = btn.getAttribute('data-filtro-estado') || 'Todas';
        render();
      });
    });

    container.querySelectorAll('[data-estado-reserva]').forEach((select) => {
      select.addEventListener('change', async (e) => {
        const reservaId = select.getAttribute('data-estado-reserva');
        const nuevoEstado = e.target.value;
        feedbackMsg = '';
        feedbackError = '';
        try {
          await actualizarEstadoReserva(reservaId, nuevoEstado, usuario);
          feedbackMsg = `Reserva ${reservaId} actualizada a "${nuevoEstado}".`;
          render();
        } catch (err) {
          feedbackError = err.message;
          render();
        }
      });
    });
  }

  inicializarDepartamentoSiFalta(usuario).catch((err) => {
    console.error('No se pudo inicializar el departamento en Firestore:', err);
  });

  const unsubDepto = escucharDepartamento((data) => {
    departamento = data;
    render();
  });

  const unsubReservas = escucharTodasLasReservas(usuario, (lista) => {
    reservas = lista;
    render();
  });

  return () => {
    unsubDepto();
    unsubReservas();
  };
}
