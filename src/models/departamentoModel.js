export const DEPARTAMENTO_DOC_ID = 'cusco-principal';

export const GALERIA_RESPALDO = [
  {
    url: '/images/dormitorios.jpg',
    titulo: 'Dormitorios (Principal grande y Secundaria)',
  },
  {
    url: '/images/bano-ducha.jpg',
    titulo: 'Baño Privado con Ducha Caliente',
  },
  {
    url: '/images/sala-comedor-cocina.jpg',
    titulo: 'Sala, Comedor y Cocina Integrada',
  },
  {
    url: '/images/smart-tv.jpg',
    titulo: 'Smart TV Grande y Área Social',
  },
];

export const DEPARTAMENTO_DEFAULT = {
  id: DEPARTAMENTO_DOC_ID,
  titulo: 'Departamento Privado QOSQOGO — Cusco',
  ubicacion: 'Wanchaq / Centro Histórico, Cusco, Perú',
  descripcion:
    'Departamento completo y privado pensado para tu estadía en Cusco: 2 habitaciones cómodas, baño privado con ducha de agua caliente permanente y una amplia sala-comedor-cocina integrada.',
  habitacionGrande: '1 habitación principal grande con cama Queen, ropa de cama andina y ropero amplio',
  habitacionPequena: '1 habitación secundaria pequeña con cama individual, velador y espacio de guardado',
  banoDuchaCaliente: true,
  areaSocialIntegrada: 'Amplio ambiente integrado de sala, comedor para 4 personas y cocina totalmente equipada',
  tvGrande: true,
  wifiVeloz: true,
  capacidadMaxima: 4,
  precioNoche: 180,
  disponible: true,
  galeriaFotos: [],
  fechasBloqueadas: [],
  reglasEstadia: [
    'Check-in desde las 14:00 · Check-out hasta las 11:00',
    'Capacidad máxima de 4 huéspedes (propiedad completa exclusiva)',
    'Prohibido fumar dentro del departamento',
    'Respetar el horario de descanso del edificio (22:00 a 07:00)',
  ],
};

export function normalizarGaleriaFotos(rawGaleria) {
  if (!Array.isArray(rawGaleria)) return [];
  return rawGaleria
    .map((item, idx) => {
      if (typeof item === 'string') {
        const url = item.trim();
        return url ? { url, titulo: `Ambiente ${idx + 1}` } : null;
      }
      if (item && typeof item === 'object' && typeof item.url === 'string') {
        const url = item.url.trim();
        if (!url) return null;
        return {
          url,
          titulo: String(item.titulo || `Ambiente ${idx + 1}`).trim(),
        };
      }
      return null;
    })
    .filter(Boolean);
}

export function obtenerGaleriaMostrar(departamento) {
  const personalizadas = normalizarGaleriaFotos(departamento?.galeriaFotos);
  return personalizadas.length > 0 ? personalizadas : GALERIA_RESPALDO;
}

export function formatSoles(monto) {
  const valor = Number(monto || 0);
  return `S/ ${valor.toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function crearDepartamentoModel(raw = {}) {
  return {
    ...DEPARTAMENTO_DEFAULT,
    ...raw,
    id: DEPARTAMENTO_DOC_ID,
    descripcion: String(raw.descripcion ?? DEPARTAMENTO_DEFAULT.descripcion),
    banoDuchaCaliente: Boolean(raw.banoDuchaCaliente ?? DEPARTAMENTO_DEFAULT.banoDuchaCaliente),
    tvGrande: Boolean(raw.tvGrande ?? DEPARTAMENTO_DEFAULT.tvGrande),
    wifiVeloz: Boolean(raw.wifiVeloz ?? DEPARTAMENTO_DEFAULT.wifiVeloz),
    precioNoche: Number(raw.precioNoche ?? DEPARTAMENTO_DEFAULT.precioNoche),
    disponible: Boolean(raw.disponible ?? DEPARTAMENTO_DEFAULT.disponible),
    galeriaFotos: normalizarGaleriaFotos(raw.galeriaFotos),
    fechasBloqueadas: Array.isArray(raw.fechasBloqueadas) ? raw.fechasBloqueadas : [],
    reglasEstadia: Array.isArray(raw.reglasEstadia)
      ? raw.reglasEstadia
      : DEPARTAMENTO_DEFAULT.reglasEstadia,
  };
}
