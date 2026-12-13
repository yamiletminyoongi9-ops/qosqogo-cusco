# Arquitectura y Diseño Técnico (plan.md) - QOSQOGO

## 1. Stack Tecnológico
- **Agente de Desarrollo (SDD):** Antigravity APP.
- **Diseño de Interfaces (UI):** Google Stitch (pantallas móviles).
- **Frontend:** HTML5, CSS3 (Tailwind CSS) y JavaScript Modular (ES6+) / Vite.
- **Backend y Servicios Cloud:** Firebase Authentication (Google y Correo/Contraseña), Cloud Firestore, Firestore Security Rules y Firebase Hosting (`*.web.app`).

## 2. Estructura de Carpetas
QOSQOGO/
├── project-rules.md
├── spec.md
├── plan.md
├── tasks.md
├── walkthrough.md
├── firestore.rules
├── firebase.json
├── design/
│   └── stitch/
└── src/
    ├── models/
    │   ├── departamentoModel.js
    │   └── reservaModel.js
    ├── services/
    │   ├── firebaseConfig.js
    │   ├── authService.js
    │   ├── departamentoService.js
    │   └── reservasService.js
    ├── screens/
    │   ├── loginScreen.js
    │   ├── inicioDepartamentoScreen.js
    │   ├── reservarScreen.js
    │   ├── confirmacionScreen.js
    │   ├── misReservasScreen.js
    │   └── adminPanelScreen.js
    └── components/
        ├── navbar.js
        └── ambienteBadge.js

## 3. Mapa de Navegación (Rutas Independientes)
- **Vista Cliente (`/`, `rol: "cliente"`):** Iniciar Sesión (`/`) → Inicio (Departamento en Cusco) → Reservar Estadía / Servicios → Confirmación → Mis Reservas. Sin ningún enlace, botón ni pestaña visible hacia administración.
- **Ventana Exclusiva Administradora (`/admin`, `rol: "admin"`):** Ruta independiente `/admin` con formulario dedicado de Correo y Contraseña → verificación `rol === "admin"` en `usuarios/{uid}` → Panel Exclusivo Administradora (si no es `"admin"`, cierra sesión/bloquea con `"Acceso restringido solo para la administradora"` y redirige a `/`).