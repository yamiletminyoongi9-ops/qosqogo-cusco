export const ESTADOS_RESERVA = ['Pendiente', 'Confirmada', 'Cancelada', 'Activa', 'Completada'];

export const SERVICIOS_EXTRAS = [
  {
    id: 'ninguno',
    nombre: 'Sin servicio adicional',
    descripcion: 'Solo estadía en el departamento completo',
    precio: 0,
    porNoche: false,
  },
  {
    id: 'recojo',
    nombre: 'Recojo del aeropuerto',
    descripcion: 'Traslado privado desde el Aeropuerto Velasco Astete',
    precio: 35,
    porNoche: false,
  },
  {
    id: 'limpieza',
    nombre: 'Limpieza extra',
    descripcion: 'Servicio adicional de limpieza y cambio de toallas',
    precio: 40,
    porNoche: false,
  },
  {
    id: 'desayuno',
    nombre: 'Desayuno cusqueño',
    descripcion: 'Pan chuta, queso andino, mate de coca o café pasado por noche',
    precio: 25,
    porNoche: true,
  },
];

export function obtenerFechaHoyISO() {
  const ahora = new Date();
  const year = ahora.getFullYear();
  const month = String(ahora.getMonth() + 1).padStart(2, '0');
  const day = String(ahora.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function calcularNoches(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const inicio = new Date(`${checkIn}T00:00:00Z`);
  const fin = new Date(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime())) return 0;
  const diffMs = fin.getTime() - inicio.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function hayCruceFechas(inicioA, finA, inicioB, finB) {
  return inicioA < finB && finA > inicioB;
}

export function calcularTotalSoles({ noches, precioNoche, servicioExtraId }) {
  const nochesValidas = Math.max(0, Number(noches || 0));
  const tarifa = Math.max(0, Number(precioNoche || 0));
  const servicio = SERVICIOS_EXTRAS.find((s) => s.id === servicioExtraId) || SERVICIOS_EXTRAS[0];

  const subtotalAlojamiento = nochesValidas * tarifa;
  const costoServicio = servicio.porNoche ? servicio.precio * nochesValidas : servicio.precio;
  const totalSoles = subtotalAlojamiento + costoServicio;

  return {
    servicio,
    servicioNombre: servicio.nombre,
    subtotalAlojamiento,
    costoServicio,
    totalSoles,
  };
}

export function validarFormularioReserva({
  checkIn,
  checkOut,
  huespedes,
  disponible = true,
  capacidadMaxima = 4,
  rangosOcupados = [],
}) {
  if (!disponible) {
    return {
      valido: false,
      noches: 0,
      error: 'El departamento se encuentra temporalmente no disponible por la administradora.',
    };
  }

  if (!checkIn || !checkOut) {
    return {
      valido: false,
      noches: 0,
      error: 'Debes seleccionar las fechas de check-in y check-out para continuar.',
    };
  }

  const hoy = obtenerFechaHoyISO();
  if (checkIn < hoy) {
    return {
      valido: false,
      noches: 0,
      error: 'La fecha de check-in no puede ser anterior a hoy.',
    };
  }

  const noches = calcularNoches(checkIn, checkOut);
  if (noches <= 0) {
    return {
      valido: false,
      noches: 0,
      error: 'La fecha de check-out debe ser posterior a la fecha de check-in (mínimo 1 noche).',
    };
  }

  const numHuespedes = Number(huespedes);
  if (!Number.isInteger(numHuespedes) || numHuespedes < 1 || numHuespedes > capacidadMaxima) {
    return {
      valido: false,
      noches,
      error: `La cantidad de huéspedes debe estar entre 1 y ${capacidadMaxima}.`,
    };
  }

  const conflicto = rangosOcupados.find((rango) =>
    hayCruceFechas(checkIn, checkOut, rango.checkIn, rango.checkOut)
  );
  if (conflicto) {
    return {
      valido: false,
      noches,
      error: `Las fechas seleccionadas se cruzan con un período ocupado o bloqueado (${conflicto.checkIn} al ${conflicto.checkOut}).`,
    };
  }

  return {
    valido: true,
    noches,
    error: null,
  };
}

export function crearReservaModel(raw = {}) {
  return {
    id: raw.id || '',
    uidCliente: raw.uidCliente || '',
    nombreCliente: raw.nombreCliente || 'Huésped',
    correoCliente: raw.correoCliente || '',
    checkIn: raw.checkIn || '',
    checkOut: raw.checkOut || '',
    noches: Number(raw.noches || 0),
    huespedes: Number(raw.huespedes || 1),
    servicioExtra: raw.servicioExtra || 'Sin servicio adicional',
    totalSoles: Number(raw.totalSoles || 0),
    estado: ESTADOS_RESERVA.includes(raw.estado) ? raw.estado : 'Pendiente',
    fechaCreacion: raw.fechaCreacion || new Date().toISOString(),
  };
}
