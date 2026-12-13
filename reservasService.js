import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  calcularTotalSoles,
  crearReservaModel,
  ESTADOS_RESERVA,
  validarFormularioReserva,
} from '../models/reservaModel.js';
import { escucharDepartamento, obtenerDepartamentoActual } from './departamentoService.js';
import { db, isFirebaseConfigured } from './firebaseConfig.js';

const STORAGE_RESERVAS_KEY = 'qosqogo_local_reservas_v1';
const reservasListeners = new Set();

function sumarDiasISO(dias) {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  const year = fecha.getFullYear();
  const month = String(fecha.getMonth() + 1).padStart(2, '0');
  const day = String(fecha.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function loadLocalReservas() {
  try {
    const raw = localStorage.getItem(STORAGE_RESERVAS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map(crearReservaModel);
      }
    }
  } catch {
    // Fallback a semilla
  }

  const seed = [
    crearReservaModel({
      id: 'QSG-2026-101',
      uidCliente: 'cliente-demo-01',
      nombreCliente: 'Lucía Quispe',
      correoCliente: 'viajero@qosqogo.pe',
      checkIn: sumarDiasISO(6),
      checkOut: sumarDiasISO(9),
      noches: 3,
      huespedes: 2,
      servicioExtra: 'Recojo del aeropuerto',
      totalSoles: 575,
      estado: 'Confirmada',
      fechaCreacion: new Date(Date.now() - 86400000 * 2).toISOString(),
    }),
    crearReservaModel({
      id: 'QSG-2026-102',
      uidCliente: 'cliente-externo-02',
      nombreCliente: 'Carlos Mendoza',
      correoCliente: 'carlos.mendoza@correo.pe',
      checkIn: sumarDiasISO(14),
      checkOut: sumarDiasISO(16),
      noches: 2,
      huespedes: 3,
      servicioExtra: 'Desayuno cusqueño',
      totalSoles: 410,
      estado: 'Pendiente',
      fechaCreacion: new Date(Date.now() - 3600000 * 5).toISOString(),
    }),
  ];
  localStorage.setItem(STORAGE_RESERVAS_KEY, JSON.stringify(seed));
  return seed;
}

function saveLocalReservas(reservas) {
  localStorage.setItem(STORAGE_RESERVAS_KEY, JSON.stringify(reservas));
  reservasListeners.forEach((cb) => cb(reservas));
}

function ordenarPorFechaDesc(lista) {
  return [...lista].sort((a, b) => {
    const fa = new Date(a.fechaCreacion || 0).getTime();
    const fb = new Date(b.fechaCreacion || 0).getTime();
    return fb - fa;
  });
}

function mapSnapshotDoc(docSnap) {
  const data = docSnap.data();
  const fechaCreacion =
    typeof data.fechaCreacion?.toDate === 'function'
      ? data.fechaCreacion.toDate().toISOString()
      : data.fechaCreacion || new Date().toISOString();
  return crearReservaModel({
    ...data,
    id: docSnap.id,
    fechaCreacion,
  });
}

export function escucharReservasUsuario(uidCliente, callback) {
  if (!uidCliente) {
    callback([]);
    return () => {};
  }

  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'reservas'), where('uidCliente', '==', uidCliente));
    return onSnapshot(
      q,
      (snap) => {
        callback(ordenarPorFechaDesc(snap.docs.map(mapSnapshotDoc)));
      },
      (err) => {
        console.error('Error escuchando reservas del cliente:', err);
        callback([]);
      }
    );
  }

  const emit = (all) => {
    const own = all.filter((r) => r.uidCliente === uidCliente);
    callback(ordenarPorFechaDesc(own));
  };
  reservasListeners.add(emit);
  emit(loadLocalReservas());
  return () => {
    reservasListeners.delete(emit);
  };
}

export function escucharTodasLasReservas(usuarioActual, callback) {
  if (!usuarioActual || usuarioActual.rol !== 'admin') {
    callback([]);
    return () => {};
  }

  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'reservas'));
    return onSnapshot(
      q,
      (snap) => {
        callback(ordenarPorFechaDesc(snap.docs.map(mapSnapshotDoc)));
      },
      (err) => {
        console.error('Error escuchando todas las reservas:', err);
        callback([]);
      }
    );
  }

  const emit = (all) => callback(ordenarPorFechaDesc(all));
  reservasListeners.add(emit);
  emit(loadLocalReservas());
  return () => {
    reservasListeners.delete(emit);
  };
}

export function escucharRangosOcupados(usuarioActual, callback) {
  let deptoBloqueos = [];
  let reservasActivas = [];

  const emit = () => {
    const rangos = [
      ...deptoBloqueos.map((b) => ({
        checkIn: b.checkIn,
        checkOut: b.checkOut,
        origen: 'bloqueo',
      })),
      ...reservasActivas
        .filter((r) => r.estado !== 'Completada' && r.estado !== 'Cancelada')
        .map((r) => ({
          checkIn: r.checkIn,
          checkOut: r.checkOut,
          origen: 'reserva',
        })),
    ];
    callback(rangos);
  };

  const unsubDepto = escucharDepartamento((depto) => {
    deptoBloqueos = depto.fechasBloqueadas || [];
    emit();
  });

  if (isFirebaseConfigured && db) {
    let unsubRes = () => {};
    if (usuarioActual?.uid) {
      const q =
        usuarioActual.rol === 'admin'
          ? query(collection(db, 'reservas'))
          : query(collection(db, 'reservas'), where('uidCliente', '==', usuarioActual.uid));
      unsubRes = onSnapshot(
        q,
        (snap) => {
          reservasActivas = snap.docs.map(mapSnapshotDoc);
          emit();
        },
        () => {
          reservasActivas = [];
          emit();
        }
      );
    }
    return () => {
      unsubDepto();
      unsubRes();
    };
  }

  const localListener = (all) => {
    reservasActivas = all;
    emit();
  };
  reservasListeners.add(localListener);
  localListener(loadLocalReservas());

  return () => {
    unsubDepto();
    reservasListeners.delete(localListener);
  };
}

export async function crearReserva({ checkIn, checkOut, huespedes, servicioExtraId }, usuarioActual) {
  if (!usuarioActual) {
    throw new Error('Debes iniciar sesión para realizar una reserva.');
  }

  const depto = await obtenerDepartamentoActual();
  const bloqueos = depto.fechasBloqueadas || [];

  let rangosOcupados = bloqueos.map((b) => ({ checkIn: b.checkIn, checkOut: b.checkOut }));
  if (!isFirebaseConfigured) {
    const reservasExistentes = loadLocalReservas().filter(
      (r) => r.estado !== 'Completada' && r.estado !== 'Cancelada'
    );
    rangosOcupados = [
      ...rangosOcupados,
      ...reservasExistentes.map((r) => ({ checkIn: r.checkIn, checkOut: r.checkOut })),
    ];
  }

  const validacion = validarFormularioReserva({
    checkIn,
    checkOut,
    huespedes,
    disponible: depto.disponible,
    capacidadMaxima: depto.capacidadMaxima,
    rangosOcupados,
  });

  if (!validacion.valido) {
    throw new Error(validacion.error);
  }

  const calculo = calcularTotalSoles({
    noches: validacion.noches,
    precioNoche: depto.precioNoche,
    servicioExtraId,
  });

  if (isFirebaseConfigured && db) {
    const payload = {
      uidCliente: usuarioActual.uid,
      nombreCliente: usuarioActual.nombre,
      correoCliente: usuarioActual.correo,
      checkIn,
      checkOut,
      noches: validacion.noches,
      huespedes: Number(huespedes),
      servicioExtra: calculo.servicioNombre,
      totalSoles: calculo.totalSoles,
      estado: 'Pendiente',
      fechaCreacion: serverTimestamp(),
    };
    const docRef = await addDoc(collection(db, 'reservas'), payload);
    return crearReservaModel({
      ...payload,
      id: docRef.id,
      fechaCreacion: new Date().toISOString(),
    });
  }

  const reservas = loadLocalReservas();
  const codigo = `QSG-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 900))}`;
  const nuevaReserva = crearReservaModel({
    id: codigo,
    uidCliente: usuarioActual.uid,
    nombreCliente: usuarioActual.nombre,
    correoCliente: usuarioActual.correo,
    checkIn,
    checkOut,
    noches: validacion.noches,
    huespedes: Number(huespedes),
    servicioExtra: calculo.servicioNombre,
    totalSoles: calculo.totalSoles,
    estado: 'Pendiente',
    fechaCreacion: new Date().toISOString(),
  });

  saveLocalReservas([nuevaReserva, ...reservas]);
  return nuevaReserva;
}

export async function actualizarEstadoReserva(reservaId, nuevoEstado, usuarioActual) {
  if (!usuarioActual || usuarioActual.rol !== 'admin') {
    throw new Error('Acceso denegado: solo la administradora puede cambiar el estado de las reservas.');
  }
  if (!ESTADOS_RESERVA.includes(nuevoEstado)) {
    throw new Error('Estado de reserva no válido.');
  }

  if (isFirebaseConfigured && db) {
    const ref = doc(db, 'reservas', reservaId);
    await updateDoc(ref, { estado: nuevoEstado });
    return true;
  }

  const reservas = loadLocalReservas();
  const idx = reservas.findIndex((r) => r.id === reservaId);
  if (idx === -1) {
    throw new Error('Reserva no encontrada.');
  }
  reservas[idx] = { ...reservas[idx], estado: nuevoEstado };
  saveLocalReservas([...reservas]);
  return true;
}
