/** Preferir v4. v3 es la misma situación, menos expresiva. v5 = situaciones nuevas.
 *  En este repo v4 no trae SVG (solo GIF transparente y MP4). v3 y v5 sí.
 *  El MP4 tiene fondo sólido #F7F8F9: no se pide desde bmShow. */
const BM_BASE = '/animacion';
const BM_HAS_SVG = { v3: true, v4: false, v5: true };

const BM_STATES = {
  welcome:        { ver: 'v4', slug: '01-saludo' },
  idle:           { ver: 'v4', slug: '01-saludo' },
  buscando:       { ver: 'v4', slug: '03-buscando' },
  analizando:     { ver: 'v4', slug: '02-analizando' },
  pensando:       { ver: 'v4', slug: '12-pensando' },
  bot:            { ver: 'v4', slug: '04-bot-detectado' },
  humano:         { ver: 'v4', slug: '05-humano-verificado' },
  medidor:        { ver: 'v4', slug: '10-medidor' },
  exito:          { ver: 'v4', slug: '11-celebracion' },
  errorRed:       { ver: 'v4', slug: '06-error-conexion' },
  error404:       { ver: 'v4', slug: '07-error-404' },
  cuotaYoutube:   { ver: 'v4', slug: '08-cuota-agotada' },
  sinComentarios: { ver: 'v4', slug: '09-sin-comentarios' },
  despedida:      { ver: 'v5', slug: '13-despedida' },
  durmiendo:      { ver: 'v5', slug: '14-durmiendo' },
  subiendo:       { ver: 'v5', slug: '15-subiendo-archivo' },
  spam:           { ver: 'v5', slug: '16-furioso-spam' },
  esperando:      { ver: 'v5', slug: '17-aburrido-esperando' },
  meGusta:        { ver: 'v5', slug: '18-me-gusta' },
  alerta:         { ver: 'v5', slug: '19-alerta-seguridad' },
  tip:            { ver: 'v5', slug: '20-consejo-tip' },
  ayuda:          { ver: 'v5', slug: '21-tutorial-ayuda' },
  mantenimiento:  { ver: 'v5', slug: '22-mantenimiento' },
  enviado:        { ver: 'v5', slug: '23-mensaje-enviado' },
  sesionExpirada: { ver: 'v5', slug: '24-sesion-expirada' },
};

/** Avatar de boti: no es un solo GIF. En reposo rota este arreglo de emociones. */
const BM_AVATAR = ['welcome', 'pensando', 'meGusta', 'medidor', 'tip', 'ayuda', 'exito', 'humano'];

const BM_ALT = {
  welcome: 'BotMeter te saluda',
  idle: 'BotMeter te saluda',
  buscando: 'Buscando el video',
  analizando: 'Analizando comentarios',
  pensando: 'Pensando',
  bot: 'Riesgo alto de bots',
  humano: 'Los comentarios se parecen a humanos',
  medidor: 'Medidor de riesgo',
  exito: 'Análisis completado',
  errorRed: 'Error de conexión',
  error404: 'Video no encontrado',
  cuotaYoutube: 'Cuota de YouTube agotada',
  sinComentarios: 'Sin comentarios para analizar',
  despedida: 'Hasta pronto',
  durmiendo: 'BotMeter en reposo',
  subiendo: 'Subiendo archivo',
  spam: 'Campaña de spam',
  esperando: 'La espera se alarga',
  meGusta: 'Listo',
  alerta: 'Aviso de seguridad',
  tip: 'Consejo',
  ayuda: 'Ayuda',
  mantenimiento: 'boti en mantenimiento',
  enviado: 'Mensaje enviado',
  sesionExpirada: 'La sesión de esta pestaña se quedó quieta'
};

function bmReduce() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function bmSrc(state, ext) {
  const s = BM_STATES[state];
  if (!s) return null;
  let ver = s.ver;
  let use = ext || (bmReduce() ? 'svg' : 'gif');
  if (use === 'mp4') use = 'mp4';
  if (use === 'svg' && !BM_HAS_SVG[ver]) ver = 'v3';
  return BM_BASE + '/' + ver + '/' + s.slug + '.' + use;
}

/** Alternativa v3 (misma situación 01–12). v5 no tiene gemelo en v3. */
function bmSrcV3(state, ext) {
  const s = BM_STATES[state];
  if (!s || s.ver === 'v5') return bmSrc(state, ext);
  return BM_BASE + '/v3/' + s.slug + '.' + (ext || 'svg');
}

function bmShow(imgEl, state, ext) {
  const src = bmSrc(state, ext);
  if (!imgEl || !src) return;
  imgEl.dataset.bmState = state;
  if (BM_ALT[state]) imgEl.alt = BM_ALT[state];
  if (imgEl.getAttribute('src') !== src) imgEl.src = src;
}
