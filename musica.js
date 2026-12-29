// Búsqueda oficial de YouTube y tarjetas de enlace (sin reproductor incrustado).
// Firestore conserva únicamente el ID del vídeo elegido.
const Musica = (() => {
  const API_BASE = 'https://www.googleapis.com/youtube/v3';
  const API_KEY = window.CONFIG?.youtube?.apiKey || '';
  const CONSENT_KEY = 'arbolitos-youtube-privacy-v2';
  const metadatos = new Map(); // Caché solo en memoria durante esta sesión.
  const peticiones = new Set();
  let consentimientoSesion = false;
  let turnoGlobal = 0;

  const crear = (tag, clase, texto) => {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== undefined) n.textContent = texto;
    return n;
  };
  const icono = () => '<svg class="ic" aria-hidden="true"><use href="#i-youtube"/></svg>';
  const tieneConsentimiento = () => {
    if (consentimientoSesion) return true;
    try { return localStorage.getItem(CONSENT_KEY) === 'aceptado'; }
    catch { return false; }
  };
  const registrarConsentimiento = () => {
    consentimientoSesion = true;
    try { localStorage.setItem(CONSENT_KEY,'aceptado'); } catch {}
  };
  const urlVideo = id => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;

  function extraerId(valor) {
    const texto = String(valor || '').trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(texto)) return texto;
    try {
      const u = new URL(texto);
      const host = u.hostname.toLowerCase().replace(/^www\./, '');
      if (!['youtube.com','m.youtube.com','music.youtube.com','youtu.be'].includes(host)) return null;
      let id = '';
      if (host === 'youtu.be') id = u.pathname.split('/').filter(Boolean)[0] || '';
      else if (u.pathname === '/watch') id = u.searchParams.get('v') || '';
      else {
        const partes = u.pathname.split('/').filter(Boolean);
        if (['embed','shorts','live','v'].includes(partes[0])) id = partes[1] || '';
      }
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    } catch { return null; }
  }

  function mensajeError(error) {
    const razon = error?.reason || error?.message || '';
    if (!API_KEY) return 'Falta configurar la clave de YouTube Data API en config.js.';
    if (/quotaExceeded|dailyLimitExceeded/i.test(razon)) return 'Se alcanzó el límite diario de búsquedas de YouTube. Prueba más tarde o mañana.';
    if (/keyInvalid|invalid API key/i.test(razon)) return 'La clave de YouTube API no es válida. Revisa config.js.';
    if (/accessNotConfigured|serviceDisabled/i.test(razon)) return 'YouTube Data API v3 no está habilitada en Google Cloud.';
    if (/referer|referrer|API_KEY_HTTP_REFERRER_BLOCKED/i.test(razon)) return 'Google bloqueó la clave para este dominio. Autoriza https://arbolitos-dy.github.io/* en sus restricciones.';
    if (/forbidden|permissionDenied/i.test(razon)) return 'Google rechazó la solicitud. Revisa las restricciones de la clave y que YouTube Data API v3 esté habilitada.';
    return 'No se pudo conectar con YouTube. Comprueba tu conexión e inténtalo de nuevo.';
  }

  async function api(endpoint, parametros) {
    if (!API_KEY) throw new Error('missing_api_key');
    const control = new AbortController();
    peticiones.add(control);
    const q = new URLSearchParams({...parametros, key:API_KEY});
    try {
      const respuesta = await fetch(`${API_BASE}/${endpoint}?${q}`, {signal:control.signal});
      let datos;
      try { datos = await respuesta.json(); }
      catch { throw new Error('Respuesta no válida de YouTube.'); }
      if (!respuesta.ok || datos.error) {
        const e = new Error(datos.error?.message || `YouTube API: ${respuesta.status}`);
        e.reason = datos.error?.errors?.[0]?.reason || datos.error?.status || '';
        throw e;
      }
      return datos;
    } finally { peticiones.delete(control); }
  }

  function guardarMetadato(id, snippet) {
    if (!id || !snippet) return;
    metadatos.set(id, {
      titulo: snippet.title || 'Vídeo de YouTube',
      canal: snippet.channelTitle || 'YouTube',
      miniatura: snippet.thumbnails?.maxres?.url || snippet.thumbnails?.high?.url
        || snippet.thumbnails?.medium?.url || snippet.thumbnails?.default?.url || ''
    });
  }

  async function obtenerMetadato(id) {
    if (metadatos.has(id)) return metadatos.get(id);
    const datos = await api('videos', {part:'snippet', id});
    const video = (datos.items || []).find(x => x.id === id);
    if (!video) return null;
    guardarMetadato(id, video.snippet);
    return metadatos.get(id) || null;
  }

  function actualizarTarjeta(nodo, meta) {
    if (!meta) return;
    const titulo = nodo.querySelector('.youtube-card-title');
    const canal = nodo.querySelector('.youtube-card-channel');
    const img = nodo.querySelector('.youtube-card-thumb img');
    const placeholder = nodo.querySelector('.youtube-thumb-placeholder');
    if (titulo) titulo.textContent = meta.titulo;
    if (canal) canal.textContent = meta.canal;
    if (img && meta.miniatura) {
      img.onerror = () => { img.hidden = true; if (placeholder) placeholder.hidden = false; };
      img.src = meta.miniatura;
      img.alt = `Miniatura de ${meta.titulo}`;
      img.hidden = false;
      if (placeholder) placeholder.hidden = true;
    }
  }

  function tarjeta(cancion) {
    const id = extraerId(cancion?.videoId || cancion?.youtubeId || cancion?.enlace);
    if (!id) {
      return crear('div','youtube-legacy',
        'Esta carta conserva una canción de la versión anterior. Edítala para elegir una canción de YouTube.');
    }

    const tarjeta = crear('a','youtube-card');
    tarjeta.href = urlVideo(id);
    tarjeta.target = '_blank';
    tarjeta.rel = 'noopener noreferrer';
    tarjeta.setAttribute('aria-label','Abrir esta canción en YouTube');

    const miniatura = crear('div','youtube-card-thumb');
    const imagen = crear('img');
    imagen.alt = '';
    imagen.loading = 'lazy';
    imagen.hidden = true;
    const marca = crear('span','youtube-thumb-placeholder');
    marca.innerHTML = icono() + '<span>YouTube</span>';
    const reproducir = crear('span','youtube-thumb-play');
    reproducir.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6.4 17.8 12l-9.3 5.6Z" fill="currentColor"/></svg>';
    miniatura.append(imagen,marca,reproducir);

    const detalles = crear('div','youtube-card-details');
    const titulo = crear('strong','youtube-card-title',cancion?.titulo || 'Canción de YouTube');
    const canal = crear('small','youtube-card-channel','Pulsa para abrir el vídeo en YouTube');
    const ir = crear('span','youtube-card-open');
    ir.innerHTML = icono() + '<span>Ver en YouTube</span><svg class="ic yt-ext" aria-hidden="true"><use href="#i-externo"/></svg>';
    detalles.append(titulo,canal,ir);
    tarjeta.append(miniatura,detalles);

    // No se consulta YouTube hasta que la persona haya aceptado el aviso.
    if (tieneConsentimiento()) {
      const meta = metadatos.get(id);
      if (meta) actualizarTarjeta(tarjeta,meta);
      else obtenerMetadato(id).then(m => actualizarTarjeta(tarjeta,m)).catch(() => {
        if (canal.isConnected) canal.textContent = 'Pulsa para abrir el vídeo en YouTube';
      });
    }
    return tarjeta;
  }

  function parar() {
    turnoGlobal++;
    for (const control of peticiones) control.abort();
    peticiones.clear();
  }

  function selector(caja, inicial, alCambiar = () => {}) {
    let cancion = inicial ? {...inicial} : null;
    let formularioAbierto = false;
    let consultaActiva = 0;

    const boton = (texto, clase, accion) => {
      const b = crear('button',clase,texto);
      b.type = 'button';
      b.addEventListener('click',accion);
      return b;
    };
    const aviso = (nodo,texto) => { if (nodo) nodo.textContent = texto; };
    const publicar = valor => {
      cancion = valor ? {proveedor:'youtube',videoId:valor.videoId} : null;
      alCambiar(cancion);
      formularioAbierto = false;
      render();
    };

    function consentimiento(alAceptar, contenedor) {
      const bloque = crear('div','youtube-consent-prompt');
      const texto = crear('p','youtube-consent-text');
      texto.append(document.createTextNode('Arbolitos utiliza YouTube para buscar canciones. Al continuar, aceptas el '));
      const privacidad = crear('a','','aviso de privacidad');
      privacidad.href = './privacidad-youtube.html';
      privacidad.target = '_blank';
      privacidad.rel = 'noopener';
      const terminos = crear('a','','Condiciones del Servicio de YouTube');
      terminos.href = 'https://www.youtube.com/t/terms';
      terminos.target = '_blank';
      terminos.rel = 'noopener';
      texto.append(privacidad,document.createTextNode(' y las '),terminos,'.');

      const acciones = crear('div','youtube-consent-actions');
      const aceptar = boton('Aceptar y continuar','youtube-confirm',() => {
        registrarConsentimiento();
        bloque.remove();
        alAceptar();
      });
      const cancelar = boton('Ahora no','youtube-consent-cancel',() => bloque.remove());
      acciones.append(aceptar,cancelar);
      bloque.append(texto,acciones);
      contenedor.prepend(bloque);
      aceptar.focus();
    }

    function continuarConConsentimiento(contenedor, accion) {
      if (tieneConsentimiento()) {
        accion();
        return;
      }
      contenedor.querySelector('.youtube-consent-prompt')?.remove();
      consentimiento(accion,contenedor);
    }

    function mostrarSkeleton(resultados) {
      resultados.replaceChildren(...[0,1,2].map(() => {
        const fila = crear('div','youtube-skeleton');
        fila.setAttribute('aria-hidden','true');
        const thumb = crear('div','yt-sk-thumb');
        const info = crear('div','yt-sk-info');
        info.append(crear('div','yt-sk-line'),crear('div','yt-sk-line corta'));
        fila.append(thumb,info);
        return fila;
      }));
    }

    async function buscar(input,resultados,mensaje,buscarBtn) {
      const q = input.value.trim();
      if (q.length < 2) { aviso(mensaje,'Escribe al menos dos caracteres para buscar.'); input.focus(); return; }
      if (!API_KEY) { aviso(mensaje,mensajeError(new Error('missing_api_key'))); return; }
      const turno = ++consultaActiva;
      buscarBtn.disabled = true;
      buscarBtn.classList.add('cargando');
      buscarBtn.innerHTML = '<span class="yt-spin" aria-hidden="true"></span><span>Buscando</span>';
      mostrarSkeleton(resultados);
      aviso(mensaje,'Buscando en YouTube…');
      try {
        // No limitamos los resultados a vídeos insertables: se abren directamente en YouTube.
        const datos = await api('search', {
          part:'snippet', q, type:'video', maxResults:'8',
          regionCode:'DO', relevanceLanguage:'es', safeSearch:'strict'
        });
        if (turno !== consultaActiva) return;
        const items = (datos.items || []).map(item => {
          const id = item.id?.videoId;
          if (!id) return null;
          guardarMetadato(id,item.snippet || {});
          return {id,...metadatos.get(id)};
        }).filter(Boolean);
        resultados.replaceChildren();
        if (!items.length) { aviso(mensaje,'No se encontraron canciones. Prueba con otro título o artista.'); return; }

        for (const item of items) {
          const fila = crear('button','youtube-result');
          fila.type = 'button';
          const img = crear('img');
          img.loading = 'lazy';
          img.alt = '';
          if (item.miniatura) img.src = item.miniatura;
          const info = crear('span','youtube-result-info');
          info.append(crear('strong','',item.titulo),crear('small','',item.canal));
          const elegir = crear('span','youtube-result-select','Elegir');
          fila.append(img,info,elegir);
          fila.addEventListener('click',() => publicar({videoId:item.id}));
          resultados.append(fila);
        }
        aviso(mensaje,`${items.length} resultados. Elige la canción que quieres compartir.`);
        resultados.scrollIntoView({block:'nearest', behavior:'smooth'});
      } catch (e) {
        if (turno === consultaActiva && e.name !== 'AbortError') {
          resultados.replaceChildren();
          aviso(mensaje,mensajeError(e));
        }
      } finally {
        if (turno === consultaActiva) {
          buscarBtn.disabled = false;
          buscarBtn.classList.remove('cargando');
          buscarBtn.textContent = 'Buscar';
        }
      }
    }

    function formulario() {
      parar();
      formularioAbierto = true;
      const form = crear('section','youtube-form');
      const cab = crear('div','youtube-search-brand');
      const marca = crear('span','youtube-mark');
      marca.innerHTML = icono();
      cab.append(marca,crear('strong','','Buscar canciones en YouTube'));

      const buscador = crear('div','youtube-search-row');
      const campo = crear('div','youtube-search-field');
      const lupa = crear('span','youtube-search-icon');
      lupa.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-buscar"/></svg>';
      const input = crear('input');
      input.type = 'search';
      input.autocomplete = 'off';
      input.placeholder = 'Canción, artista o palabras de la letra';
      input.setAttribute('aria-label','Canción, artista o palabras de la letra');
      input.enterKeyHint = 'search';

      const limpiarBtn = crear('button','youtube-clear');
      limpiarBtn.type = 'button';
      limpiarBtn.hidden = true;
      limpiarBtn.setAttribute('aria-label','Limpiar búsqueda');
      limpiarBtn.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg>';

      campo.append(lupa,input,limpiarBtn);

      const resultados = crear('div','youtube-results');
      const mensaje = crear('small','youtube-error','');
      mensaje.setAttribute('role','status');
      const buscarBtn = boton('Buscar','youtube-confirm',() => {
        const q = input.value.trim();
        if (q.length < 2) { aviso(mensaje,'Escribe al menos dos caracteres para buscar.'); input.focus(); return; }
        if (!API_KEY) { aviso(mensaje,mensajeError(new Error('missing_api_key'))); return; }
        continuarConConsentimiento(form,() => void buscar(input,resultados,mensaje,buscarBtn));
      });

      const actualizarLimpiar = () => { limpiarBtn.hidden = !input.value.length; };
      // En móviles, el teclado puede reducir el viewport visual después del foco.
      // Recentramos el campo dentro de la hoja también después de ese reajuste.
      const revelarCampo = () => {
        const dialogo = caja.closest('dialog');
        if (!dialogo || !dialogo.open) return;
        const campoVisible = () => {
          if (!input.isConnected) return;
          const r = input.getBoundingClientRect();
          const d = dialogo.getBoundingClientRect();
          const margenSuperior = 54, margenInferior = 28;
          if (r.top < d.top + margenSuperior || r.bottom > d.bottom - margenInferior) {
            dialogo.scrollBy({
              top: r.top - d.top - Math.max(margenSuperior, (d.height - r.height) / 2),
              behavior: 'smooth'
            });
          }
        };
        requestAnimationFrame(campoVisible);
        setTimeout(campoVisible, 180);
        setTimeout(campoVisible, 420);
      };
      input.addEventListener('focus', revelarCampo);
      input.addEventListener('click', revelarCampo);
      input.addEventListener('input', actualizarLimpiar);
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          buscarBtn.click();
        }
      });
      limpiarBtn.addEventListener('click', () => {
        consultaActiva++;
        parar();
        input.value = '';
        actualizarLimpiar();
        resultados.replaceChildren();
        aviso(mensaje,'');
        buscarBtn.disabled = false;
        buscarBtn.classList.remove('cargando');
        buscarBtn.textContent = 'Buscar';
        input.focus();
      });

      buscador.append(campo,buscarBtn);
      const acciones = crear('div','youtube-form-actions');
      acciones.append(boton('Cancelar','',() => { formularioAbierto = false; render(); }));
      form.append(cab,buscador,mensaje,resultados,acciones);
      caja.replaceChildren(form);
      requestAnimationFrame(() => {
        form.scrollIntoView({block:'nearest', behavior:'smooth'});
        // El foco normal permite que el teclado móvil se abra al entrar al buscador.
        input.focus();
      });
    }

    function render() {
      consultaActiva++;
      parar();
      if (formularioAbierto) return formulario();
      if (!cancion) {
        const vacio = boton('','youtube-empty',formulario);
        const marca = crear('span','youtube-mark');
        marca.innerHTML = icono();
        const copia = crear('span','youtube-copy');
        copia.append(crear('strong','','Añadir canción'),crear('small','','Busca en YouTube'));
        vacio.append(marca,copia,crear('span','youtube-plus','＋'));
        caja.replaceChildren(vacio);
        return;
      }
      const tarjetaElegida = tarjeta(cancion);
      const acciones = crear('div','youtube-actions');
      acciones.append(
        boton('Cambiar','boton-carta',formulario),
        boton('Quitar','boton-carta',() => publicar(null))
      );
      if (tarjetaElegida.classList.contains('youtube-legacy')) {
        caja.replaceChildren(tarjetaElegida,boton('Añadir canción de YouTube','youtube-empty',formulario),boton('Quitar canción','boton-carta',() => publicar(null)));
      } else caja.replaceChildren(tarjetaElegida,acciones);
    }

    render();
    return () => cancion;
  }

  return {parar,tarjeta,selector,extraerId};
})();
