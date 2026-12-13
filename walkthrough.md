# Evidencias y Cierre Técnico (walkthrough.md) — QOSQOGO

## 1. Resumen de Implementación
Se desarrolló y desplegó **QOSQOGO**, aplicación móvil web (Mobile-First) para gestionar reservas y estadías de un único departamento privado en Cusco (2 habitaciones: 1 habitación principal grande y 1 habitación secundaria pequeña; 1 baño completo con ducha de agua caliente; ambiente amplio integrado de sala-comedor-cocina; Smart TV grande y Wi-Fi veloz), con moneda oficial en Soles (`S/`), paleta Boutique Cusqueña (`#9A3412`, `#1E293B`, `#D97706`, `#059669`, `#F8FAFC`) y pie de página `"QOSQOGO — Cusco"`.

La aplicación separa por completo dos rutas independientes:
- **Vista Cliente (`/`):** Acceso de huéspedes mediante Google Sign-In y Correo/Contraseña (`rol: "cliente"`), ficha del departamento en Cusco, formulario de reserva validado con cálculo automático en `S/`, comprobante de confirmación inmediato y vista exclusiva **Mis Reservas**, sin ningún enlace o pestaña hacia administración.
- **Ventana Exclusiva de Administradora (`/admin`):** Ruta independiente con formulario dedicado de Correo y Contraseña (`signInWithEmailAndPassword`) que valida en Cloud Firestore (`usuarios/{uid}`) que `rol === "admin"`. Si el usuario no tiene `rol === "admin"`, cierra la sesión, muestra `"Acceso restringido solo para la administradora"` y redirige a `/`.

## 2. Arquitectura Firebase y Seguridad
- **Proyecto Firebase:** `qosqogo-cusco-2026` (Web App `1:110357607434:web:415ae14f9709a8edbb1bf3`).
- **Servicios activos:** Firebase Authentication, Cloud Firestore (base de datos `(default)`), Firestore Security Rules (`firestore.rules`), índices (`firestore.indexes.json`) y Firebase Hosting (`firebase.json`).
- **Reglas de seguridad (`firestore.rules`):**
  - `departamento/{docId}`: lectura permitida a usuarios autenticados; escritura exclusiva para `rol == "admin"`.
  - `reservas/{reservaId}`: creación autenticada vinculada al `uidCliente` del propio usuario con estado inicial `"Pendiente"`; lectura restringida al propietario (`uidCliente == request.auth.uid`) o a la administradora (`rol == "admin"`); actualización y eliminación exclusivas para `rol == "admin"`.
  - `usuarios/{uid}`: registro inicial forzado a `rol == "cliente"`; lectura y gestión global reservada a `rol == "admin"`.

## 3. Casos de Prueba Verificados
- **CP-01 (Vista Cliente `/` sin accesos administrativos):** Verificado en viewport móvil (`390×844`) que `/` no muestra enlaces, botones ni pestañas administrativas, mantiene el pie de página `"QOSQOGO — Cusco"` y cero desbordamiento horizontal.
- **CP-02 (Protección Estricta en `/admin`):** Verificado que un usuario con `rol: "cliente"` que intenta abrir `/admin` o iniciar sesión en `/admin` es bloqueado, su sesión se cierra, muestra `"Acceso restringido solo para la administradora"` y redirige a `/`.
- **CP-03 (Validación de Reserva y Comprobante en `S/`):** Bloqueo de fechas vacías, invertidas o superpuestas, cálculo automático de noches y servicios adicionales en `S/`, registro en estado `"Pendiente"` y visualización en **Mis Reservas**.
- **CP-04 (Gestión de Administradora en `/admin`):** Acceso con cuenta `rol: "admin"`, actualización de estados de reservas (`Pendiente` → `Confirmada` → `Activa` → `Completada`), configuración de tarifa por noche en `S/` y bloqueo de fechas.
- **CP-05 (Build y Despliegue en Firebase Hosting):** Build de producción con Vite (`34` módulos transformados en `dist/`) y despliegue exitoso de Hosting, `firestore.rules` e índices en `qosqogo-cusco-2026`.

## 4. Entregables Operativos
- **URL Pública Producción (Firebase Hosting):** https://qosqogo-cusco-2026.web.app
- **URL Panel Exclusivo Administradora:** https://qosqogo-cusco-2026.web.app/admin
- **Dominio para Firebase Authentication (Dominios Autorizados):** `qosqogo-cusco-2026.web.app` (y `qosqogo-cusco-2026.firebaseapp.com`)
- **Consola del Proyecto Firebase:** https://console.firebase.google.com/project/qosqogo-cusco-2026/overview
