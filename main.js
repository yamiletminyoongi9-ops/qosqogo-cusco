import './style.css';
import {
  bindNavbarEvents,
  renderBottomNav,
  renderFooter,
  renderTopHeader,
} from './components/navbar.js';
import { renderAdminPanelScreen } from './screens/adminPanelScreen.js';
import { renderConfirmacionScreen } from './screens/confirmacionScreen.js';
import { renderInicioDepartamentoScreen } from './screens/inicioDepartamentoScreen.js';
import { renderLoginScreen } from './screens/loginScreen.js';
import { renderMisReservasScreen } from './screens/misReservasScreen.js';
import { renderReservarScreen } from './screens/reservarScreen.js';
import { cerrarSesion, observarSesion } from './services/authService.js';

const appRoot = document.querySelector('#app');

const state = {
  usuario: null,
  route: 'login',
  esVentanaAdmin: false,
  ultimaReserva: null,
  avisoSeguridad: '',
  bloqueandoAcceso: false,
  cleanupScreen: null,
};

const CLIENT_ROUTES = ['login', 'inicio', 'reservar', 'confirmacion', 'mis-reservas'];

function esRutaAdminActual() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const hash = window.location.hash.replace(/^#/, '').trim();
  return path === '/admin' || hash === 'admin' || hash === '/admin';
}

function resolveClientRoute() {
  const hash = window.location.hash.replace(/^#/, '').trim();
  if (CLIENT_ROUTES.includes(hash)) {
    return hash;
  }
  return state.usuario ? 'inicio' : 'login';
}

async function redirigirPorAccesoRestringido(mensaje) {
  if (state.bloqueandoAcceso) return;
  state.bloqueandoAcceso = true;
  try {
    if (state.usuario) {
      await cerrarSesion();
      state.usuario = null;
    }
  } finally {
    state.bloqueandoAcceso = false;
  }
  state.esVentanaAdmin = false;
  state.ultimaReserva = null;
  state.avisoSeguridad = mensaje || 'Acceso restringido solo para la administradora';
  state.route = 'login';
  window.history.replaceState(null, '', '/');
  window.scrollTo({ top: 0, behavior: 'instant' });
  renderApp();
}

function navigateClient(targetRoute, options = {}) {
  state.esVentanaAdmin = false;
  let nextRoute = CLIENT_ROUTES.includes(targetRoute) ? targetRoute : 'inicio';

  if (!state.usuario) {
    nextRoute = 'login';
  } else if (nextRoute === 'login') {
    nextRoute = 'inicio';
  }

  if (!options.mantenerAviso) {
    state.avisoSeguridad = '';
  }

  state.route = nextRoute;
  const targetUrl = nextRoute === 'login' ? '/' : `/#${nextRoute}`;
  if (window.location.pathname + window.location.hash !== targetUrl) {
    window.history.replaceState(null, '', targetUrl);
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
  renderApp();
}

function enterAdminWindow() {
  if (state.usuario && state.usuario.rol !== 'admin') {
    redirigirPorAccesoRestringido('Acceso restringido solo para la administradora');
    return;
  }

  state.esVentanaAdmin = true;
  state.avisoSeguridad = '';
  state.route = 'admin';
  if (window.location.pathname !== '/admin' || window.location.hash) {
    window.history.replaceState(null, '', '/admin');
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
  renderApp();
}

function renderApp() {
  if (typeof state.cleanupScreen === 'function') {
    state.cleanupScreen();
    state.cleanupScreen = null;
  }

  const enAdmin = state.esVentanaAdmin;

  appRoot.innerHTML = `
    <div class="app-shell flex flex-col min-h-screen bg-white border-x border-slate-200/90 sm:rounded-[28px] sm:my-0 shadow-2xl overflow-x-clip">
      ${renderTopHeader({ usuario: state.usuario, esVentanaAdmin: enAdmin })}
      ${
        state.avisoSeguridad
          ? `
            <div class="mt-3 w-full px-4">
              <div role="alert" class="flex items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                <span>${state.avisoSeguridad}</span>
                <button type="button" id="btn-cerrar-aviso" class="text-red-700 underline cursor-pointer shrink-0">Cerrar</button>
              </div>
            </div>
          `
          : ''
      }
      <main id="screen-container" class="flex-1 w-full min-w-0 bg-[#F8FAFC]"></main>
      ${renderFooter()}
      ${renderBottomNav(state.usuario, state.route, enAdmin)}
    </div>
  `;

  bindNavbarEvents(appRoot, {
    currentRoute: state.route,
    onNavigate: (r) => {
      if (enAdmin) return;
      navigateClient(r);
    },
    onCerrarSesion: async () => {
      await cerrarSesion();
      state.ultimaReserva = null;
      if (enAdmin) {
        state.usuario = null;
        enterAdminWindow();
      } else {
        navigateClient('login');
      }
    },
  });

  appRoot.querySelector('#btn-cerrar-aviso')?.addEventListener('click', () => {
    state.avisoSeguridad = '';
    renderApp();
  });

  const screenContainer = appRoot.querySelector('#screen-container');

  if (enAdmin) {
    state.cleanupScreen = renderAdminPanelScreen(screenContainer, {
      usuario: state.usuario,
      onAdminLoginSuccess: (user) => {
        state.usuario = user;
        enterAdminWindow();
      },
      onAccesoDenegado: (msg) => {
        redirigirPorAccesoRestringido(msg);
      },
    });
    return;
  }

  switch (state.route) {
    case 'login':
      state.cleanupScreen = renderLoginScreen(screenContainer, {
        onLoginSuccess: (user) => {
          state.usuario = user;
          navigateClient('inicio');
        },
      });
      break;

    case 'inicio':
      state.cleanupScreen = renderInicioDepartamentoScreen(screenContainer, {
        usuario: state.usuario,
        onNavigate: (r) => navigateClient(r),
      });
      break;

    case 'reservar':
      state.cleanupScreen = renderReservarScreen(screenContainer, {
        usuario: state.usuario,
        onNavigate: (r) => navigateClient(r),
        onReservaCreada: (reserva) => {
          state.ultimaReserva = reserva;
          navigateClient('confirmacion');
        },
      });
      break;

    case 'confirmacion':
      state.cleanupScreen = renderConfirmacionScreen(screenContainer, {
        reserva: state.ultimaReserva,
        onNavigate: (r) => navigateClient(r),
      });
      break;

    case 'mis-reservas':
      state.cleanupScreen = renderMisReservasScreen(screenContainer, {
        usuario: state.usuario,
        onNavigate: (r) => navigateClient(r),
      });
      break;

    default:
      navigateClient('inicio');
      break;
  }
}

function handleLocationChange() {
  if (esRutaAdminActual()) {
    enterAdminWindow();
  } else {
    navigateClient(resolveClientRoute(), { mantenerAviso: Boolean(state.avisoSeguridad) });
  }
}

window.addEventListener('hashchange', handleLocationChange);
window.addEventListener('popstate', handleLocationChange);

observarSesion((user) => {
  if (state.bloqueandoAcceso) return;
  state.usuario = user;

  if (esRutaAdminActual()) {
    if (user && user.rol !== 'admin') {
      redirigirPorAccesoRestringido('Acceso restringido solo para la administradora');
      return;
    }
    enterAdminWindow();
    return;
  }

  navigateClient(resolveClientRoute(), { mantenerAviso: Boolean(state.avisoSeguridad) });
});
