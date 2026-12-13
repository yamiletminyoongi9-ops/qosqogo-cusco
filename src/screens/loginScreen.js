import {
  iniciarSesionCorreo,
  iniciarSesionGoogle,
  registrarClienteCorreo,
} from '../services/authService.js';
import { isFirebaseConfigured } from '../services/firebaseConfig.js';

export function renderLoginScreen(container, { onLoginSuccess }) {
  let modo = 'login'; // 'login' | 'registro'
  let cargando = false;
  let errorMsg = '';

  function render() {
    const esRegistro = modo === 'registro';

    container.innerHTML = `
      <section class="w-full px-4 py-5">
        <!-- Hero visual Boutique Cusqueña -->
        <div class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#9A3412] via-[#7C2D12] to-[#1E293B] p-6 text-white shadow-lg">
          <div class="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-[#D97706]/25 blur-2xl"></div>
          <div class="relative">
            <span class="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-amber-100 backdrop-blur-xs">
              <span class="h-1.5 w-1.5 rounded-full bg-[#D97706]"></span>
              Cusco · Departamento Privado Completo
            </span>
            <h1 class="mt-3 font-display text-2xl font-extrabold tracking-tight">
              Bienvenido a QOSQOGO
            </h1>
            <p class="mt-1.5 text-xs leading-relaxed text-amber-50/90">
              Reserva tu estadía privada en Cusco con 2 habitaciones, ducha caliente, sala-comedor-cocina amplia, Smart TV y Wi-Fi veloz.
            </p>
          </div>
        </div>

        <!-- Tarjeta de Autenticación -->
        <div class="mt-5 rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm">
          <div class="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              id="tab-modo-login"
              class="rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
                !esRegistro ? 'bg-white text-[#9A3412] shadow-xs' : 'text-slate-600 hover:text-[#1E293B]'
              }"
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              id="tab-modo-registro"
              class="rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
                esRegistro ? 'bg-white text-[#9A3412] shadow-xs' : 'text-slate-600 hover:text-[#1E293B]'
              }"
            >
              Registrarme
            </button>
          </div>

          ${
            errorMsg
              ? `
                <div role="alert" class="mt-4 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  ${errorMsg}
                </div>
              `
              : ''
          }

          <form id="form-auth" class="mt-4 space-y-3.5" novalidate>
            ${
              esRegistro
                ? `
                  <div>
                    <label for="auth-nombre" class="block text-xs font-semibold text-[#1E293B] mb-1">
                      Nombre completo
                    </label>
                    <input
                      id="auth-nombre"
                      type="text"
                      required
                      autocomplete="name"
                      placeholder="Ej. Ana María Flores"
                      class="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#1E293B] outline-none focus:border-[#9A3412] focus:bg-white focus:ring-2 focus:ring-[#9A3412]/15"
                    />
                  </div>
                `
                : ''
            }

            <div>
              <label for="auth-correo" class="block text-xs font-semibold text-[#1E293B] mb-1">
                Correo electrónico
              </label>
              <input
                id="auth-correo"
                type="email"
                required
                autocomplete="email"
                placeholder="tucorreo@ejemplo.com"
                class="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#1E293B] outline-none focus:border-[#9A3412] focus:bg-white focus:ring-2 focus:ring-[#9A3412]/15"
              />
            </div>

            <div>
              <label for="auth-clave" class="block text-xs font-semibold text-[#1E293B] mb-1">
                Contraseña
              </label>
              <input
                id="auth-clave"
                type="password"
                required
                autocomplete="${esRegistro ? 'new-password' : 'current-password'}"
                placeholder="Mínimo 6 caracteres"
                class="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#1E293B] outline-none focus:border-[#9A3412] focus:bg-white focus:ring-2 focus:ring-[#9A3412]/15"
              />
            </div>

            ${
              esRegistro
                ? `<p class="text-[11px] text-slate-500">Al registrarte se creará tu cuenta con perfil de <strong>Cliente / Huésped</strong>.</p>`
                : ''
            }

            <button
              type="submit"
              ${cargando ? 'disabled' : ''}
              class="w-full rounded-xl bg-[#9A3412] py-3 text-sm font-bold text-white shadow-sm hover:bg-[#7C2D12] active:scale-[0.99] disabled:opacity-60 transition cursor-pointer"
            >
              ${cargando ? 'Procesando...' : esRegistro ? 'Crear cuenta de Cliente' : 'Ingresar a QOSQOGO'}
            </button>
          </form>

          <div class="my-4 flex items-center gap-3">
            <div class="h-px flex-1 bg-slate-200"></div>
            <span class="text-[11px] font-medium text-slate-400">o continúa con</span>
            <div class="h-px flex-1 bg-slate-200"></div>
          </div>

          <button
            type="button"
            id="btn-google-login"
            ${cargando ? 'disabled' : ''}
            class="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-[#1E293B] hover:bg-slate-50 active:scale-[0.99] disabled:opacity-60 transition cursor-pointer"
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12Z"/>
              <path fill="#34A853" d="M3.5 7.4l3.2 2.3C7.6 7.6 9.6 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 8.3 2.4 5.1 4.5 3.5 7.4Z"/>
              <path fill="#FBBC05" d="M12 21.6c2.5 0 4.7-.8 6.3-2.3l-2.9-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.6 3.2 4.9 5.3 8.8 5.3Z"/>
              <path fill="#4285F4" d="M21.2 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.2-1 2.2-2 2.9l2.9 2.4c1.7-1.6 2.9-4 2.9-7.6Z"/>
            </svg>
            Continuar con Google
          </button>

          ${
            !isFirebaseConfigured
              ? `
                <div class="mt-5 rounded-2xl border border-[#059669]/30 bg-emerald-50/60 p-3.5 text-xs text-[#1E293B]">
                  <p class="font-bold text-[#059669]">Modo Local de Pruebas (Huésped)</p>
                  <p class="mt-1 text-[11px] text-slate-600">
                    Ingresa con un clic usando nuestra cuenta demo de viajero o crea una cuenta nueva:
                  </p>
                  <button
                    type="button"
                    id="btn-demo-cliente"
                    class="mt-2.5 w-full rounded-xl border border-[#059669]/30 bg-white px-3 py-2 text-left hover:bg-emerald-50/70 transition cursor-pointer"
                  >
                    <span class="block font-bold text-[#059669]">Ingresar como Huésped Demo</span>
                    <span class="block text-[10px] text-slate-500">viajero@qosqogo.pe</span>
                  </button>
                </div>
              `
              : ''
          }
        </div>
      </section>
    `;

    container.querySelector('#tab-modo-login')?.addEventListener('click', () => {
      modo = 'login';
      errorMsg = '';
      render();
    });

    container.querySelector('#tab-modo-registro')?.addEventListener('click', () => {
      modo = 'registro';
      errorMsg = '';
      render();
    });

    container.querySelector('#form-auth')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (cargando) return;
      errorMsg = '';
      const correo = container.querySelector('#auth-correo')?.value || '';
      const clave = container.querySelector('#auth-clave')?.value || '';
      const nombre = container.querySelector('#auth-nombre')?.value || '';

      cargando = true;
      render();
      try {
        const user =
          modo === 'registro'
            ? await registrarClienteCorreo({ nombre, correo, clave })
            : await iniciarSesionCorreo(correo, clave);
        onLoginSuccess(user);
      } catch (err) {
        errorMsg = err.message || 'No se pudo iniciar sesión.';
        cargando = false;
        render();
      }
    });

    container.querySelector('#btn-google-login')?.addEventListener('click', async () => {
      if (cargando) return;
      errorMsg = '';
      cargando = true;
      render();
      try {
        const user = await iniciarSesionGoogle();
        onLoginSuccess(user);
      } catch (err) {
        errorMsg = err.message || 'No se pudo iniciar sesión con Google.';
        cargando = false;
        render();
      }
    });

    container.querySelector('#btn-demo-cliente')?.addEventListener('click', async () => {
      if (cargando) return;
      cargando = true;
      render();
      try {
        const user = await iniciarSesionCorreo('viajero@qosqogo.pe', 'Cliente2026!');
        onLoginSuccess(user);
      } catch (err) {
        errorMsg = err.message;
        cargando = false;
        render();
      }
    });
  }

  render();
  return () => {};
}
