import { db } from '../db/database.js';

const endpoint = process.env.GEOCODING_URL || 'https://nominatim.openstreetmap.org/search';
const reverseEndpoint = process.env.GEOCODING_REVERSE_URL
  || endpoint.replace(/\/search\/?$/i, '/reverse');
const requestTimeoutMs = Math.max(2000, Number(process.env.GEOCODING_TIMEOUT_MS || 8000));
const userAgent = process.env.GEOCODING_USER_AGENT || 'NexoCredito-SGP/1.0 (administracion@nexocredito.local)';
let ultimaConsultaExterna = 0;
let colaConsulta = Promise.resolve();

const normalizarConsulta = (direccion) => direccion.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');

const quitarDiacriticos = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const expandirAbreviaturasDominicanas = (direccion) => direccion
  .replace(/\bSDE\b/gi, 'Santo Domingo Este')
  .replace(/\bSDO\b/gi, 'Santo Domingo Oeste')
  .replace(/\bSDN\b/gi, 'Santo Domingo Norte')
  .replace(/\bDN\b/gi, 'Distrito Nacional')
  .replace(/\bR\.?\s*D\.?\b/gi, 'República Dominicana');

const agregarPais = (direccion) => /(?:rep[uú]blica dominicana|dominican republic)/i.test(direccion)
  ? direccion
  : `${direccion}, República Dominicana`;

const limpiarComas = (direccion) => direccion
  .replace(/\s*,\s*/g, ', ')
  .replace(/(?:,\s*){2,}/g, ', ')
  .replace(/^,\s*|,\s*$/g, '')
  .trim();

/**
 * Produce búsquedas de mayor a menor precisión. Nominatim no siempre contiene
 * números de vivienda o calles populares, por lo que el sector es el último
 * recurso y nunca se presenta como una ubicación exacta.
 */
export function generarConsultasGeocodificacion(direccion) {
  const expandida = limpiarComas(expandirAbreviaturasDominicanas(direccion));
  const sinNumeroVivienda = limpiarComas(expandida
    .replace(/\s+#\s*[\p{L}\p{N}-]+/gu, '')
    .replace(/\s+no\.?\s*[\p{L}\p{N}-]+/giu, '')
    .replace(/\s+n[uú]m(?:ero)?\.?\s*[\p{L}\p{N}-]+/giu, ''));
  const segmentos = sinNumeroVivienda.split(',').map((segmento) => segmento.trim()).filter(Boolean);
  const soloSectorMunicipio = segmentos.length > 1 ? segmentos.slice(1).join(', ') : '';

  const candidatos = [
    { consulta: agregarPais(expandida), nivel_precision: 'direccion' },
    { consulta: agregarPais(sinNumeroVivienda), nivel_precision: 'calle' },
    soloSectorMunicipio
      ? { consulta: agregarPais(soloSectorMunicipio), nivel_precision: 'sector' }
      : null
  ].filter(Boolean);

  const unicos = new Set();
  return candidatos.filter(({ consulta }) => {
    const clave = normalizarConsulta(consulta);
    if (unicos.has(clave)) return false;
    unicos.add(clave);
    return true;
  });
}

function inferirPrecisionCache(direccion, nombreMostrado) {
  const primerSegmento = expandirAbreviaturasDominicanas(direccion).split(',')[0] || '';
  const calle = quitarDiacriticos(primerSegmento)
    .toLocaleLowerCase('es')
    .replace(/\s+#\s*[\p{L}\p{N}-]+/gu, '')
    .replace(/\b(calle|avenida|av\.?|carretera)\b/g, '')
    .trim();
  const mostrado = quitarDiacriticos(nombreMostrado || '').toLocaleLowerCase('es');
  return calle.length >= 3 && mostrado.includes(calle) ? 'calle' : 'sector';
}

function coincideNombreDeCalle(consulta, nombreMostrado) {
  const primerSegmento = consulta.split(',')[0] || '';
  const calleBuscada = quitarDiacriticos(primerSegmento)
    .toLocaleLowerCase('es')
    .replace(/\s+#\s*[\p{L}\p{N}-]+/gu, '')
    .replace(/\b(calle|avenida|av\.?|carretera|autopista)\b/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const mostrado = quitarDiacriticos(nombreMostrado || '')
    .toLocaleLowerCase('es')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ');

  return calleBuscada.length < 2 || mostrado.includes(calleBuscada);
}

async function respetarLimiteDeUso() {
  const espera = Math.max(0, 1100 - (Date.now() - ultimaConsultaExterna));
  if (espera > 0) {
    await new Promise((resolve) => setTimeout(resolve, espera));
  }
  ultimaConsultaExterna = Date.now();
}

async function consultarProveedor(direccion) {
  await respetarLimiteDeUso();
  const url = new URL(endpoint);
  url.searchParams.set('q', direccion);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '1');
  url.searchParams.set('countrycodes', 'do');
  url.searchParams.set('accept-language', 'es');

  const response = await fetch(url, {
    signal: AbortSignal.timeout(requestTimeoutMs),
    headers: {
      'User-Agent': userAgent,
      Accept: 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error('El servicio de mapas no está disponible en este momento.');
  }

  const resultados = await response.json();
  if (!Array.isArray(resultados) || resultados.length === 0) return null;

  const latitud = Number(resultados[0].lat);
  const longitud = Number(resultados[0].lon);
  if (!Number.isFinite(latitud) || !Number.isFinite(longitud)) return null;

  return {
    latitud,
    longitud,
    nombre_mostrado: resultados[0].display_name || direccion
  };
}

async function consultarProveedorInverso(latitud, longitud) {
  await respetarLimiteDeUso();
  const url = new URL(reverseEndpoint);
  url.searchParams.set('lat', String(latitud));
  url.searchParams.set('lon', String(longitud));
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('accept-language', 'es');

  const response = await fetch(url, {
    signal: AbortSignal.timeout(requestTimeoutMs),
    headers: {
      'User-Agent': userAgent,
      Accept: 'application/json'
    }
  });

  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error('El servicio de mapas no está disponible en este momento.');
  }

  const resultado = await response.json();
  if (!resultado || typeof resultado !== 'object') return null;
  const address = resultado.address || {};
  const calle = address.road || address.pedestrian || address.residential || address.path || '';
  const numero = address.house_number || '';
  const sector = address.neighbourhood || address.suburb || address.quarter || address.city_district || '';
  const municipio = address.city || address.town || address.municipality || address.village || '';
  const provincia = address.state || address.region || '';
  const partes = [
    [calle, numero].filter(Boolean).join(' '),
    sector,
    municipio,
    provincia
  ].filter(Boolean);
  const direccionFormateada = [...new Set(partes)].join(', ')
    || resultado.display_name
    || '';

  if (!direccionFormateada) return null;
  return {
    latitud: Number(resultado.lat),
    longitud: Number(resultado.lon),
    direccion: direccionFormateada,
    nombre_mostrado: resultado.display_name || direccionFormateada
  };
}

export const geocodificacionService = {
  async buscar(direccion) {
    if (typeof direccion !== 'string' || direccion.trim().length < 5 || direccion.length > 300) {
      throw new Error('Ingrese una dirección válida para ubicarla en el mapa.');
    }

    const direccionOriginal = direccion.trim();
    const consulta = normalizarConsulta(direccionOriginal);
    const cache = await db.prepare(`
      SELECT latitud, longitud, nombre_mostrado
      FROM geocodificacion_cache
      WHERE consulta = ?
    `).get(consulta);
    if (cache) {
      return {
        ...cache,
        fuente: 'cache',
        nivel_precision: inferirPrecisionCache(direccionOriginal, cache.nombre_mostrado)
      };
    }

    const tarea = colaConsulta.then(async () => {
      const consultas = generarConsultasGeocodificacion(direccionOriginal);
      for (const candidato of consultas) {
        const ubicacion = await consultarProveedor(candidato.consulta);
        const requiereCoincidenciaCalle = candidato.nivel_precision !== 'sector';
        if (ubicacion && (!requiereCoincidenciaCalle
          || coincideNombreDeCalle(candidato.consulta, ubicacion.nombre_mostrado))) {
          return {
            ...ubicacion,
            nivel_precision: candidato.nivel_precision,
            consulta_utilizada: candidato.consulta
          };
        }
      }
      return null;
    });
    colaConsulta = tarea.catch(() => null);
    const resultado = await tarea;
    if (!resultado) return null;

    await db.prepare(`
      INSERT INTO geocodificacion_cache (consulta, latitud, longitud, nombre_mostrado)
      VALUES (?, ?, ?, ?)
      ON CONFLICT (consulta) DO UPDATE SET
        latitud = EXCLUDED.latitud,
        longitud = EXCLUDED.longitud,
        nombre_mostrado = EXCLUDED.nombre_mostrado
    `).run(consulta, resultado.latitud, resultado.longitud, resultado.nombre_mostrado);

    return { ...resultado, fuente: 'proveedor' };
  },

  async buscarDireccionPorCoordenadas(latitudRecibida, longitudRecibida) {
    const latitud = Number(latitudRecibida);
    const longitud = Number(longitudRecibida);
    if (!Number.isFinite(latitud) || latitud < -90 || latitud > 90
      || !Number.isFinite(longitud) || longitud < -180 || longitud > 180) {
      throw new Error('Las coordenadas seleccionadas no son válidas.');
    }

    const tarea = colaConsulta.then(() => consultarProveedorInverso(latitud, longitud));
    colaConsulta = tarea.catch(() => null);
    return await tarea;
  }
};
