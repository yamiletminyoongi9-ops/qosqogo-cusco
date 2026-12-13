import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ADMIN_EMAIL, auth, db, googleProvider, isFirebaseConfigured } from './firebaseConfig.js';

const STORAGE_USERS_KEY = 'qosqogo_local_usuarios_v1';
const STORAGE_SESSION_KEY = 'qosqogo_local_session_v1';

let currentUserState = null;
const authListeners = new Set();

function notifyAuthListeners() {
  authListeners.forEach((cb) => {
    try {
      cb(currentUserState);
    } catch (err) {
      console.error('Error en listener de autenticación:', err);
    }
  });
}

function getLocalUsers() {
  try {
    const raw = localStorage.getItem(STORAGE_USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback a semilla inicial
  }

  const seed = [
    {
      uid: 'admin-qosqogo-01',
      nombre: 'Administradora QOSQOGO',
      correo: ADMIN_EMAIL,
      clave: 'AdminQosqo2026!',
      rol: 'admin',
      fechaRegistro: new Date().toISOString(),
    },
    {
      uid: 'cliente-demo-01',
      nombre: 'Lucía Quispe',
      correo: 'viajero@qosqogo.pe',
      clave: 'Cliente2026!',
      rol: 'cliente',
      fechaRegistro: new Date().toISOString(),
    },
  ];
  localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(seed));
  return seed;
}

function saveLocalUsers(users) {
  localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
}

function sanitizeUser(user) {
  if (!user) return null;
  return {
    uid: user.uid,
    nombre: user.nombre,
    correo: user.correo,
    rol: user.rol === 'admin' ? 'admin' : 'cliente',
    fechaRegistro: user.fechaRegistro || new Date().toISOString(),
  };
}

function loadLocalSession() {
  try {
    const uid = localStorage.getItem(STORAGE_SESSION_KEY);
    if (!uid) return null;
    const users = getLocalUsers();
    const found = users.find((u) => u.uid === uid);
    return sanitizeUser(found);
  } catch {
    return null;
  }
}

async function syncFirebaseUserProfile(firebaseUser, fallbackName = '') {
  const userRef = doc(db, 'usuarios', firebaseUser.uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    const data = snap.data();
    return sanitizeUser({
      uid: firebaseUser.uid,
      nombre: data.nombre || firebaseUser.displayName || 'Huésped',
      correo: data.correo || firebaseUser.email || '',
      rol: data.rol || 'cliente',
      fechaRegistro: data.fechaRegistro,
    });
  }

  // Todo nuevo usuario se registra por defecto con rol: "cliente" (RF-01)
  const newProfile = {
    uid: firebaseUser.uid,
    nombre: fallbackName || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Huésped',
    correo: firebaseUser.email || '',
    rol: 'cliente',
    fechaRegistro: serverTimestamp(),
  };
  await setDoc(userRef, newProfile);
  return sanitizeUser(newProfile);
}

function traducirErrorAuth(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos. Verifica tus datos e intenta nuevamente.';
    case 'auth/email-already-in-use':
      return 'Este correo electrónico ya está registrado. Inicia sesión para continuar.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/popup-closed-by-user':
      return 'Cerraste la ventana de Google antes de completar el acceso.';
    case 'auth/popup-blocked':
      return 'El navegador bloqueó la ventana emergente de Google. Permite ventanas emergentes e intenta nuevamente.';
    case 'auth/unauthorized-domain':
      return 'Este dominio aún no está autorizado en Firebase Authentication (Dominios autorizados).';
    case 'auth/operation-not-allowed':
      return 'Este método de acceso aún no está habilitado en Firebase Authentication.';
    default:
      return error?.message || 'No se pudo completar la autenticación.';
  }
}

if (isFirebaseConfigured && auth) {
  onAuthStateChanged(auth, async (firebaseUser) => {
    if (!firebaseUser) {
      currentUserState = null;
      notifyAuthListeners();
      return;
    }
    try {
      currentUserState = await syncFirebaseUserProfile(firebaseUser);
    } catch (err) {
      console.error('Error sincronizando perfil en Firestore:', err);
      currentUserState = sanitizeUser({
        uid: firebaseUser.uid,
        nombre: firebaseUser.displayName || 'Huésped',
        correo: firebaseUser.email || '',
        rol: 'cliente',
      });
    }
    notifyAuthListeners();
  });
} else {
  currentUserState = loadLocalSession();
}

export function observarSesion(callback) {
  authListeners.add(callback);
  callback(currentUserState);
  return () => {
    authListeners.delete(callback);
  };
}

export function obtenerUsuarioActual() {
  return currentUserState;
}

export async function iniciarSesionCorreo(correo, clave) {
  const correoNorm = String(correo || '').trim().toLowerCase();
  const claveStr = String(clave || '');
  if (!correoNorm || !claveStr) {
    throw new Error('Ingresa tu correo electrónico y contraseña.');
  }

  if (isFirebaseConfigured && auth) {
    try {
      const cred = await signInWithEmailAndPassword(auth, correoNorm, claveStr);
      currentUserState = await syncFirebaseUserProfile(cred.user);
      notifyAuthListeners();
      return currentUserState;
    } catch (err) {
      throw new Error(traducirErrorAuth(err));
    }
  }

  const users = getLocalUsers();
  const found = users.find((u) => u.correo.toLowerCase() === correoNorm && u.clave === claveStr);
  if (!found) {
    throw new Error('Correo o contraseña incorrectos. Verifica tus datos e intenta nuevamente.');
  }
  localStorage.setItem(STORAGE_SESSION_KEY, found.uid);
  currentUserState = sanitizeUser(found);
  notifyAuthListeners();
  return currentUserState;
}

export async function registrarClienteCorreo({ nombre, correo, clave }) {
  const nombreClean = String(nombre || '').trim();
  const correoNorm = String(correo || '').trim().toLowerCase();
  const claveStr = String(clave || '');

  if (nombreClean.length < 2) {
    throw new Error('Ingresa tu nombre completo (mínimo 2 caracteres).');
  }
  if (!correoNorm || !correoNorm.includes('@')) {
    throw new Error('Ingresa un correo electrónico válido.');
  }
  if (claveStr.length < 6) {
    throw new Error('La contraseña debe tener al menos 6 caracteres.');
  }

  if (isFirebaseConfigured && auth) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, correoNorm, claveStr);
      await updateProfile(cred.user, { displayName: nombreClean });
      currentUserState = await syncFirebaseUserProfile(cred.user, nombreClean);
      notifyAuthListeners();
      return currentUserState;
    } catch (err) {
      throw new Error(traducirErrorAuth(err));
    }
  }

  const users = getLocalUsers();
  if (users.some((u) => u.correo.toLowerCase() === correoNorm)) {
    throw new Error('Este correo electrónico ya está registrado. Inicia sesión para continuar.');
  }

  // Todo nuevo registro asigna obligatoriamente rol: "cliente" (RF-01)
  const newUser = {
    uid: `cli-${Date.now().toString(36)}`,
    nombre: nombreClean,
    correo: correoNorm,
    clave: claveStr,
    rol: 'cliente',
    fechaRegistro: new Date().toISOString(),
  };
  users.push(newUser);
  saveLocalUsers(users);
  localStorage.setItem(STORAGE_SESSION_KEY, newUser.uid);
  currentUserState = sanitizeUser(newUser);
  notifyAuthListeners();
  return currentUserState;
}

export async function iniciarSesionGoogle() {
  if (isFirebaseConfigured && auth && googleProvider) {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      currentUserState = await syncFirebaseUserProfile(cred.user);
      notifyAuthListeners();
      return currentUserState;
    } catch (err) {
      throw new Error(traducirErrorAuth(err));
    }
  }

  const users = getLocalUsers();
  const googleUid = 'cliente-google-01';
  let googleUser = users.find((u) => u.uid === googleUid);
  if (!googleUser) {
    googleUser = {
      uid: googleUid,
      nombre: 'Mateo Huamán (Google)',
      correo: 'mateo.cusco@gmail.com',
      clave: '',
      rol: 'cliente',
      fechaRegistro: new Date().toISOString(),
    };
    users.push(googleUser);
    saveLocalUsers(users);
  }
  localStorage.setItem(STORAGE_SESSION_KEY, googleUser.uid);
  currentUserState = sanitizeUser(googleUser);
  notifyAuthListeners();
  return currentUserState;
}

export async function cerrarSesion() {
  if (isFirebaseConfigured && auth) {
    await signOut(auth);
  }
  localStorage.removeItem(STORAGE_SESSION_KEY);
  currentUserState = null;
  notifyAuthListeners();
}
