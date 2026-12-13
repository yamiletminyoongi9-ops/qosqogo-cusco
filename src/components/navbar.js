import { isFirebaseConfigured } from '../services/firebaseConfig.js';

/**
 * Barra superior y navegación inferior móvil dentro del marco centrado (max 430px).
 * Sin barra de navegación ancha de escritorio.
 * Vista Cliente (/): sin ningún enlace, botón ni pestaña hacia administración.
 * Ventana Administradora (/admin): cabecera exclusiva para la administradora.
 */
export function renderTopHeader({ usuario, esVentanaAdmin = false }) {
  if (esVentanaAdmin) {
    const esAdmin = usuario?.rol === 'admin';
    return `
      <header class="sticky top-0 z-30 border-b border-slate-200/80 bg-[#1E293B] text-white sm:rounded-t-[28px]">
        <div class="flex items-center justify-between px-4 py-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#9A3412] text-white shadow-sm">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4Z"/>
              </svg>
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="font-display text-base font-extrabold tracking-tight text-white">QOSQOGO</span>
                <span class="rounded-md bg-[#D97706] px-1.5 py-0.5 text-[10px] font-bold text-white">ADMIN</span>
              </div>
              <p class="text-[11px] text-slate-300 leading-none mt-0.5 truncate">
                Administración · ${isFirebaseConfigured ? 'Firebase' : 'Modo Local'}
              </p>
            </div>
          </div>

          ${
            esAdmin
              ? `
                <button
                  type="button"
                  id="btn-cerrar-sesion"
                  class="shrink-0 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition cursor-pointer"
                >
                  Salir
                </button>
              `
              : ''
          }
        </div>
      </header>
    `;
  }

  return `
    <header class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md sm:rounded-t-[28px]">
      <div class="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          data-nav="${usuario ? 'inicio' : 'login'}"
          class="flex items-center gap-2.5 text-left tap-highlight-none cursor-pointer min-w-0"
        >
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#9A3412] text-white shadow-sm">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5Z" />
            </svg>
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="font-display text-base font-extrabold tracking-tight text-[#1E293B]">QOSQOGO</span>
              <span class="rounded-md bg-[#D97706]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#9A3412]">CUSCO</span>
            </div>
            <p class="text-[11px] text-slate-500 leading-none mt-0.5 truncate">
              ${isFirebaseConfigured ? 'Conectado a Firebase' : 'Modo Local Demo'}
            </p>
          </div>
        </button>

        <div class="flex items-center gap-2 shrink-0">
          ${
            usuario
              ? `
                <span class="inline-flex items-center rounded-full bg-[#059669]/10 px-2 py-0.5 text-[10px] font-semibold text-[#059669] border border-[#059669]/20">Cliente</span>
                <button
                  type="button"
                  id="btn-cerrar-sesion"
                  class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#1E293B] hover:bg-slate-100 active:scale-95 transition cursor-pointer"
                >
                  Salir
                </button>
              `
              : `
                <button
                  type="button"
                  data-nav="login"
                  class="rounded-xl bg-[#9A3412] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#7C2D12] transition cursor-pointer"
                >
                  Ingresar
                </button>
              `
          }
        </div>
      </div>
    </header>
  `;
}

export function renderBottomNav(usuario, currentRoute, esVentanaAdmin = false) {
  if (!usuario || esVentanaAdmin) return '';
  const tabs = getClientTabs();

  return `
    <nav
      aria-label="Navegación principal"
      class="sticky bottom-0 z-30 w-full border-t border-slate-200 bg-white/95 backdrop-blur-md sm:rounded-b-[28px]"
    >
      <div class="flex items-center justify-around px-2 py-1.5">
        ${tabs
          .map((tab) => {
            const active = currentRoute === tab.id;
            const activeClass = active
              ? 'text-[#9A3412] bg-[#9A3412]/10'
              : 'text-slate-500 hover:text-[#1E293B]';
            return `
              <button
                type="button"
                data-nav="${tab.id}"
                class="flex flex-1 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 px-1 text-[11px] font-semibold transition tap-highlight-none cursor-pointer ${activeClass}"
              >
                ${tab.icon}
                <span class="truncate max-w-full">${tab.shortLabel}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    </nav>
  `;
}

export function renderFooter() {
  return `
    <footer class="border-t border-slate-200/80 bg-white py-4 px-4 text-center">
      <p class="text-xs font-semibold text-[#1E293B]">QOSQOGO — Cusco</p>
      <p class="mt-0.5 text-[11px] text-slate-500">Departamento privado único en Cusco · Precios en Soles (S/)</p>
    </footer>
  `;
}

function getClientTabs() {
  return [
    {
      id: 'inicio',
      shortLabel: 'Inicio',
      icon: `<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5Z"/></svg>`,
    },
    {
      id: 'reservar',
      shortLabel: 'Reservar',
      icon: `<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path stroke-linecap="round" stroke-linejoin="round" d="M16 2v4M8 2v4M3 10h18"/></svg>`,
    },
    {
      id: 'mis-reservas',
      shortLabel: 'Mis Reservas',
      icon: `<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9 2 2 4-4"/></svg>`,
    },
  ];
}

export function bindNavbarEvents(container, { onNavigate, onCerrarSesion }) {
  container.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      const target = el.getAttribute('data-nav');
      if (target) onNavigate(target);
    });
  });

  const btnLogout = container.querySelector('#btn-cerrar-sesion');
  if (btnLogout) {
    btnLogout.addEventListener('click', onCerrarSesion);
  }
}
