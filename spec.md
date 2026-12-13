# Especificación de Requisitos (spec.md) - QOSQOGO

## 1. Descripción del Alojamiento Único en Cusco
- **Unidad Exclusiva:** Departamento privado completo en Cusco (1 sola propiedad disponible por fechas completas para evitar cruces de reservas).
- **Ambientes y Equipamiento:**
  - **2 Habitaciones:** Una habitación principal grande y una habitación secundaria pequeña.
  - **1 Baño:** Baño privado con ducha de agua caliente permanente.
  - **Área Social Integrada:** Ambiente amplio y conectado de sala, comedor y cocina equipada.
  - **Entretenimiento y Conectividad:** Televisor de pantalla grande (Smart TV) y Wi-Fi veloz.

## 2. Actores / Roles de Usuario
- **Cliente / Huésped (`rol: "cliente"`):** Viajero que visita Cusco y accede a la **Vista Cliente (`/`)**. Puede registrarse e iniciar sesión, ver los ambientes y equipamiento del departamento, verificar disponibilidad, reservar fechas o solicitar servicios adicionales (recojo, limpieza extra, desayuno) y consultar el estado de sus propias reservas. No ve ni tiene enlaces hacia el módulo de administración.
- **Administradora (`rol: "admin"`):** Única propietaria autorizada (`rol: "admin"` en Cloud Firestore). Accede exclusivamente mediante la **ruta independiente `/admin`**, que cuenta con su propio formulario de Correo y Contraseña y valida `rol === "admin"` en `usuarios/{uid}` para habilitar el **Panel Exclusivo de Administradora** (ver todas las reservas, cambiar estados `Pendiente` → `Confirmada` → `Activa` → `Completada`, bloquear fechas no disponibles y actualizar la tarifa por noche en `S/`).

## 3. Requisitos Funcionales (RF)
- **RF-01 (Inicio de Sesión y Registro Cliente en `/`):** Autenticación de huéspedes mediante Firebase Authentication (Google Sign-In y Correo electrónico/Contraseña). Todo nuevo usuario se registra por defecto con `rol: "cliente"` en `usuarios/{uid}`.
- **RF-02 (Ficha del Departamento en Cusco):** Visualización detallada del departamento único con sus 2 habitaciones (1 grande y 1 pequeña), 1 baño con ducha caliente, sala-comedor-cocina integrada amplia, TV grande, Wi-Fi veloz, reglas de estadía y tarifa por noche en `S/`.
- **RF-03 (Reserva de Estadía y Servicios):** Formulario validado para que el cliente elija fecha de check-in, fecha de check-out, cantidad de huéspedes y servicio adicional opcional, calculando automáticamente el monto total en `S/` y validando que no existan fechas vacías, invertidas o superpuestas.
- **RF-04 (Mi Estadía y Mis Reservas):** Vista personalizada donde cada cliente consulta únicamente sus propias reservas, código de confirmación, datos de llegada y estado actual.
- **RF-05 (Ventana Exclusiva de Administradora en `/admin`):** Ruta independiente `/admin` sin enlaces visibles desde `/`. Presenta un formulario dedicado de Correo y Contraseña que autentica con Firebase Auth (`signInWithEmailAndPassword`) y verifica en Firestore (`usuarios/{uid}`) que `rol === "admin"`. Si el usuario no tiene `rol === "admin"`, cierra sesión o bloquea el acceso mostrando `"Acceso restringido solo para la administradora"` y redirige a `/`. Si es `"admin"`, muestra en `/admin` la gestión global de reservas, bloqueo de fechas y configuración del departamento en `S/`.

## 4. Requisitos No Funcionales (RNF)
- **RNF-01 (Compatibilidad):** Diseño Mobile-First responsivo compatible con Chrome, Safari y Edge en smartphones y PC.
- **RNF-02 (Usabilidad):** Interfaz 100% en español con mensajes claros de validación y confirmación inmediata.
- **RNF-03 (Seguridad y Control de Roles):** Protección mediante Firebase Auth y `firestore.rules` para impedir que un cliente acceda al panel de administración o lea/modifique reservas de otros usuarios.
- **RNF-04 (Rendimiento):** Carga y sincronización en tiempo real con Cloud Firestore menor a 2 segundos.

## 5. Modelo de Datos (Cloud Firestore)
- **Colección `usuarios` (`usuarios/{uid}`):** `uid` (string), `nombre` (string), `correo` (string), `rol` (string: `"cliente"` | `"admin"`), `fechaRegistro` (timestamp).
- **Colección `departamento` (`departamento/cusco-principal`):** `titulo` (string), `ubicacion` (string), `habitacionGrande` (string), `habitacionPequena` (string), `banoDuchaCaliente` (boolean), `areaSocialIntegrada` (string), `tvGrande` (boolean), `wifiVeloz` (boolean), `precioNoche` (number), `disponible` (boolean).
- **Colección `reservas` (`reservas/{id}`):** `id` (string), `uidCliente` (string), `nombreCliente` (string), `correoCliente` (string), `checkIn` (string), `checkOut` (string), `noches` (number), `huespedes` (number), `servicioExtra` (string), `totalSoles` (number), `estado` (string), `fechaCreacion` (timestamp).

## 6. Catálogo de Pantallas (6)
1. **Iniciar Sesión / Registro Cliente (`/`)** (Google + Correo/Contraseña, sin accesos administrativos)
2. **Inicio — Departamento QOSQOGO Cusco (`/`)** (Ambientes: 2 habitaciones, ducha caliente, sala-comedor-cocina amplia, TV grande, Wi-Fi veloz y tarifa `S/`)
3. **Reservar Estadía / Servicios (`/`)** (Formulario con cálculo en `S/` y validaciones)
4. **Confirmación de Reserva (`/`)** (Comprobante inmediato guardado en Firestore)
5. **Mi Estadía y Mis Reservas (`/`)** (Historial y estado exclusivo del cliente logueado)
6. **Ventana Exclusiva Administradora (`/admin`)** (Login dedicado Correo/Contraseña + Panel de gestión global de reservas y configuración del departamento solo para `rol === "admin"`)