import { doc, getDoc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import {
  crearDepartamentoModel,
  DEPARTAMENTO_DEFAULT,
  DEPARTAMENTO_DOC_ID,
} from '../models/departamentoModel.js';
import { db, isFirebaseConfigured } from './firebaseConfig.js';

const STORAGE_DEPTO_KEY = 'qosqogo_local_departamento_v1';
const listeners = new Set();

function loadLocalDepartamento() {
  try {
    const raw = localStorage.getItem(STORAGE_DEPTO_KEY);
    if (raw) {
      return crearDepartamentoModel(JSON.parse(raw));
    }
  } catch {
    // Fallback al modelo por defecto
  }
  const initial = crearDepartamentoModel(DEPARTAMENTO_DEFAULT);
  localStorage.setItem(STORAGE_DEPTO_KEY, JSON.stringify(initial));
  return initial;
}

function saveLocalDepartamento(depto) {
  const normalized = crearDepartamentoModel(depto);
  localStorage.setItem(STORAGE_DEPTO_KEY, JSON.stringify(normalized));
  listeners.forEach((cb) => cb(normalized));
  return normalized;
}

function assertAdmin(usuarioActual) {
  if (!usuarioActual || usuarioActual.rol !== 'admin') {
    throw new Error('Acceso denegado: solo la administradora puede modificar el departamento.');
  }
}

export function escucharDepartamento(callback) {
  if (isFirebaseConfigured && db) {
    const ref = doc(db, 'departamento', DEPARTAMENTO_DOC_ID);
    const unsub = onSnapshot(
      ref,
      async (snap) => {
        if (!snap.exists()) {
          callback(crearDepartamentoModel(DEPARTAMENTO_DEFAULT));
          return;
        }
        callback(crearDepartamentoModel(snap.data()));
      },
      (err) => {
        console.error('Error escuchando departamento en Firestore:', err);
        callback(crearDepartamentoModel(DEPARTAMENTO_DEFAULT));
      }
    );
    return unsub;
  }

  listeners.add(callback);
  callback(loadLocalDepartamento());
  return () => {
    listeners.delete(callback);
  };
}

export async function obtenerDepartamentoActual() {
  if (isFirebaseConfigured && db) {
    const ref = doc(db, 'departamento', DEPARTAMENTO_DOC_ID);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return crearDepartamentoModel(snap.data());
    }
    return crearDepartamentoModel(DEPARTAMENTO_DEFAULT);
  }
  return loadLocalDepartamento();
}

export async function inicializarDepartamentoSiFalta(usuarioActual) {
  if (!isFirebaseConfigured || !db) return loadLocalDepartamento();
  assertAdmin(usuarioActual);

  const ref = doc(db, 'departamento', DEPARTAMENTO_DOC_ID);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, DEPARTAMENTO_DEFAULT);
    return crearDepartamentoModel(DEPARTAMENTO_DEFAULT);
  }
  return crearDepartamentoModel(snap.data());
}

export async function actualizarTarifaYDisponibilidad(
  { precioNoche, descripcion, disponible },
  usuarioActual
) {
  assertAdmin(usuarioActual);

  const tarifa = Number(precioNoche);
  if (Number.isNaN(tarifa) || tarifa < 30) {
    throw new Error('La tarifa por noche debe ser al menos S/ 30.00.');
  }

  const descLimpia = String(descripcion ?? '').trim();
  if (descLimpia.length < 15) {
    throw new Error('La descripción del alojamiento debe tener al menos 15 caracteres.');
  }

  if (isFirebaseConfigured && db) {
    const ref = doc(db, 'departamento', DEPARTAMENTO_DOC_ID);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...DEPARTAMENTO_DEFAULT,
        precioNoche: tarifa,
        descripcion: descLimpia,
        disponible: Boolean(disponible),
      });
    } else {
      await updateDoc(ref, {
        precioNoche: tarifa,
        descripcion: descLimpia,
        disponible: Boolean(disponible),
      });
    }
    return obtenerDepartamentoActual();
  }

  const current = loadLocalDepartamento();
  return saveLocalDepartamento({
    ...current,
    precioNoche: tarifa,
    descripcion: descLimpia,
    disponible: Boolean(disponible),
  });
}

export async function agregarFotoGaleria({ url, titulo }, usuarioActual) {
  assertAdmin(usuarioActual);

  const urlLimpia = String(url || '').trim();
  const esValida =
    urlLimpia.startsWith('https://') ||
    urlLimpia.startsWith('http://') ||
    urlLimpia.startsWith('/images/');
  if (!esValida) {
    throw new Error('Ingresa una URL válida de imagen (https://... o /images/...).');
  }

  const current = await obtenerDepartamentoActual();
  const nuevaFoto = {
    url: urlLimpia,
    titulo: String(titulo || `Ambiente ${current.galeriaFotos.length + 1}`).trim(),
  };
  const galeriaFotos = [...current.galeriaFotos, nuevaFoto];

  if (isFirebaseConfigured && db) {
    const ref = doc(db, 'departamento', DEPARTAMENTO_DOC_ID);
    await setDoc(ref, { ...current, galeriaFotos }, { merge: true });
    return galeriaFotos;
  }

  const updated = saveLocalDepartamento({ ...current, galeriaFotos });
  return updated.galeriaFotos;
}

export async function eliminarFotoGaleria(indice, usuarioActual) {
  assertAdmin(usuarioActual);

  const current = await obtenerDepartamentoActual();
  const galeriaFotos = current.galeriaFotos.filter((_, idx) => idx !== Number(indice));

  if (isFirebaseConfigured && db) {
    const ref = doc(db, 'departamento', DEPARTAMENTO_DOC_ID);
    await setDoc(ref, { ...current, galeriaFotos }, { merge: true });
    return galeriaFotos;
  }

  const updated = saveLocalDepartamento({ ...current, galeriaFotos });
  return updated.galeriaFotos;
}

export async function agregarFechaBloqueada({ checkIn, checkOut, motivo }, usuarioActual) {
  assertAdmin(usuarioActual);

  if (!checkIn || !checkOut || checkOut <= checkIn) {
    throw new Error('Selecciona un rango de fechas válido para bloquear (fin posterior al inicio).');
  }

  const nuevoBloqueo = {
    id: `blq-${Date.now().toString(36)}`,
    checkIn,
    checkOut,
    motivo: String(motivo || 'Bloqueado por administradora').trim(),
  };

  if (isFirebaseConfigured && db) {
    const current = await obtenerDepartamentoActual();
    const ref = doc(db, 'departamento', DEPARTAMENTO_DOC_ID);
    const fechasBloqueadas = [...current.fechasBloqueadas, nuevoBloqueo];
    await setDoc(ref, { ...current, fechasBloqueadas }, { merge: true });
    return fechasBloqueadas;
  }

  const current = loadLocalDepartamento();
  const updated = saveLocalDepartamento({
    ...current,
    fechasBloqueadas: [...current.fechasBloqueadas, nuevoBloqueo],
  });
  return updated.fechasBloqueadas;
}

export async function eliminarFechaBloqueada(bloqueoId, usuarioActual) {
  assertAdmin(usuarioActual);

  if (isFirebaseConfigured && db) {
    const current = await obtenerDepartamentoActual();
    const ref = doc(db, 'departamento', DEPARTAMENTO_DOC_ID);
    const fechasBloqueadas = current.fechasBloqueadas.filter((b) => b.id !== bloqueoId);
    await setDoc(ref, { ...current, fechasBloqueadas }, { merge: true });
    return fechasBloqueadas;
  }

  const current = loadLocalDepartamento();
  const updated = saveLocalDepartamento({
    ...current,
    fechasBloqueadas: current.fechasBloqueadas.filter((b) => b.id !== bloqueoId),
  });
  return updated.fechasBloqueadas;
}
