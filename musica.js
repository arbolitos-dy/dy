// Canciones: fragmentos de ~30 s del catálogo de iTunes
const Musica = (() => {
  const audio = new Audio();
  let tramo = null, boton = null;
  const ic = n => `<svg class="ic"><use href="#i-${n}"/></svg>`;
  const el = (tag, cls, txt) => Object.assign(document.createElement(tag), cls && {className:cls}, txt && {textContent:txt});
  const reloj = s => '0:' + String(Math.round(s)).padStart(2,'0');
  const seguro = u => /^https:\/\//.test(u) ? u : '';
  function parar() {
    audio.pause();
    if (boton) { boton.innerHTML = ic('play'); boton.style.setProperty('--p', 0) }
    tramo = boton = null;
  }
  const saltar = () => { if (tramo) audio.currentTime = tramo.inicio };
  function tocar(c, b) {
    const mismo = boton === b;
    parar(); if (mismo) return;
    tramo = c; boton = b; b.innerHTML = ic('pausa');
    audio.src = seguro(c.url); audio.onloadedmetadata = saltar;
    audio.play().catch(e => { if (e.name !== 'AbortError') { parar(); avisar('No se pudo reproducir la canción') } });
  }
  audio.ontimeupdate = () => {
    if (!tramo) return;
    const t = audio.currentTime;
    if (t < tramo.inicio - .5) saltar();
    else if (t >= tramo.fin) parar();
    else boton.style.setProperty('--p', (t-tramo.inicio)/(tramo.fin-tramo.inicio));
  };
  audio.onended = parar;
  function tarjeta(c) {
    const t = el('div','cancion'), img = el('img'), info = el('div'), a = el('a','','Ver en Apple Music'), b = el('button');
    img.src = seguro(c.arte); img.alt = '';
    a.href = seguro(c.enlace); a.target = '_blank'; a.rel = 'noopener';
    info.append(el('b','',c.titulo), el('span','',c.artista), a);
    b.type = 'button'; b.innerHTML = ic('play'); b.setAttribute('aria-label','Escuchar'); b.onclick = () => tocar(c, b);
    t.append(img, info, b); return t;
  }
  // JSONP: forma documentada por Apple, sin bloqueos de CORS
  function buscar(term) {
    return new Promise((ok, mal) => {
      const cb = 'itunes' + Date.now(), s = el('script');
      const cerrar = () => { delete window[cb]; s.remove(); clearTimeout(t) };
      const t = setTimeout(() => { cerrar(); mal() }, 9000);
      window[cb] = d => { cerrar(); ok(d.results.filter(x => x.previewUrl).map(x => ({id:x.trackId, titulo:x.trackName, artista:x.artistName, arte:x.artworkUrl100, url:x.previewUrl, enlace:x.trackViewUrl}))) };
      s.onerror = () => { cerrar(); mal() };
      s.src = `https://itunes.apple.com/search?media=music&entity=song&limit=8&term=${encodeURIComponent(term)}&callback=${cb}`;
      document.head.append(s);
    });
  }
  function selector(caja, inicial, alCambiar) {
    let c = inicial ? {...inicial} : null, espera, turno = 0;
    const cambiar = v => { parar(); c = v; pintar(); alCambiar(c) };
    const accion = (icono, texto, alTocar) => { const b = el('button','boton-carta'); b.type = 'button'; b.innerHTML = ic(icono) + texto; b.onclick = alTocar; return b };
    function busqueda() {
      parar();
      const i = el('input'), lista = el('div','resultados');
      i.type = 'search'; i.placeholder = 'Canción o artista'; i.enterKeyHint = 'search';
      i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); i.blur() } };
      i.oninput = () => {
        clearTimeout(espera); const q = i.value.trim(), n = ++turno;
        if (q.length < 2) return lista.replaceChildren();
        espera = setTimeout(async () => {
          lista.textContent = 'Buscando…';
          try {
            const r = await buscar(q); if (n !== turno) return;
            if (!r.length) return lista.textContent = 'No encontré esa canción. Prueba con otro nombre.';
            lista.replaceChildren(...r.map(x => {
              const t = tarjeta({...x, inicio:0, fin:30});
              t.onclick = e => { if (!e.target.closest('button,a')) cambiar({...x, inicio:0, fin:15}) };
              return t;
            }));
          } catch { if (n === turno) lista.textContent = 'No se pudo buscar. Revisa tu conexión.' }
        }, 700);
      };
      caja.replaceChildren(i, lista, accion('x', 'Cancelar', pintar)); i.focus();
    }
    function pintar() {
      turno++; clearTimeout(espera); parar();
      if (!c) return caja.replaceChildren(accion('nota', 'Añadir canción', busqueda));
      const onda = el('div','onda'), r = el('input'), rango = el('small'), tiempos = el('div','tramos'), botones = el('div','par');
      const barras = Array.from({length:40}, (_,k) => { const s = el('i'); s.style.height = 25 + Math.abs(Math.sin(c.id*.001 + k*2.3))*75 + '%'; return s });
      r.type = 'range'; r.min = 0; r.step = 1; r.setAttribute('aria-label','Inicio del fragmento');
      const marcar = () => {
        const largo = c.fin - c.inicio;
        r.max = 30 - largo; r.value = c.inicio;
        barras.forEach((s,k) => s.classList.toggle('on', k*.75 >= c.inicio && k*.75 < c.fin));
        for (const b of tiempos.children) b.setAttribute('aria-pressed', parseInt(b.textContent) === largo);
        rango.textContent = `Desliza para elegir: ${reloj(c.inicio)} a ${reloj(c.fin)}`;
      };
      const mover = (ini, largo) => { parar(); c.inicio = Math.max(0, Math.min(ini, 30-largo)); c.fin = c.inicio + largo; marcar() };
      r.oninput = () => mover(Number(r.value), c.fin - c.inicio);
      tiempos.append(...[10,15,30].map(n => { const b = el('button','',n+' s'); b.type = 'button'; b.onclick = () => mover(c.inicio, n); return b }));
      botones.append(accion('nota', 'Cambiar', busqueda), accion('borrar', 'Quitar', () => cambiar(null)));
      onda.append(...barras, r); marcar();
      caja.replaceChildren(tarjeta(c), onda, rango, tiempos, botones);
    }
    pintar();
    return () => c;
  }
  return {parar, tarjeta, selector};
})();
