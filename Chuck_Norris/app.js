// Constants de les APIs, del correu i del carrusel.
const URL_CATEGORIES = '/api/chucknorris/jokes/categories';
const URL_JOKE = '/api/chucknorris/jokes/random';
const URL_TRANSLATE = 'https://api.mymemory.translated.net/get';
const CORREU = 'EL_MEU_CORREU@EXEMPLE.COM';
const TOTAL_INICIAL = 3;

const TEMES_MEME = ['impacte', 'rayes', 'flames', 'neon', 'retro', 'comic'];

// Elements del DOM.
const categoriaSelect = document.getElementById('categoria');
const botonMas = document.getElementById('mesAcudits');
const botonAnterior = document.getElementById('anterior');
const botonSiguiente = document.getElementById('seguent');
const viewport = document.getElementById('carrusel');
const pista = document.getElementById('pista');
const estado = document.getElementById('estat');
const estadoTexto = document.getElementById('estatTexto');
const indicador = document.getElementById('indicador');
const puntos = document.getElementById('puntos');

// Estat intern del carrusel, les peticions i la traducció.
let indiceActual = 0;
let peticionesActivas = 0;
let versionCarrusel = 0;
let toqueInicioX = 0;
let toqueInicioY = 0;
const traduccions = new Map();

// Mostra "Carregant…" mentre hi haja peticions obertes.
async function mostrarCarga() {
  try {
    peticionesActivas += 1;
    estadoTexto.textContent = 'Carregant…';
    estado.classList.remove('error');
    estado.hidden = false;
  } catch (error) {
    console.error(error);
  }
}

// Amaga l'estat quan acaben totes les peticions.
async function ocultarCarga() {
  try {
    peticionesActivas = Math.max(0, peticionesActivas - 1);
    if (peticionesActivas === 0 && !estado.classList.contains('error')) {
      estadoTexto.textContent = '';
      estado.hidden = true;
    }
  } catch (error) {
    console.error(error);
  }
}

// Mostra un error clar sense detalls tècnics.
async function mostrarError(missatge) {
  try {
    const detall = missatge instanceof Error && missatge.message
      ? ` (${missatge.message})`
      : '';
    estadoTexto.textContent = typeof missatge === 'string'
      ? missatge
      : `Error: no s’han pogut carregar les dades${detall}. Torna-ho a provar.`;
    estado.classList.add('error');
    estado.hidden = false;
    console.error(missatge);
  } catch (error) {
    console.error(error);
  }
}

// Bloqueja el filtre i "Més acudits" mentre es carrega.
async function bloquejarControls(bloquejat) {
  try {
    botonMas.disabled = bloquejat;
    categoriaSelect.disabled = bloquejat;
  } catch (error) {
    await mostrarError(error);
  }
}

// Petició única amb control d'estat.
async function peticion(url) {
  try {
    await mostrarCarga();
    const respuesta = await fetch(url);
    if (!respuesta.ok) {
      throw new Error(`Resposta HTTP ${respuesta.status}`);
    }
    return await respuesta.json();
  } catch (error) {
    await mostrarError(error);
    return null;
  } finally {
    await ocultarCarga();
  }
}

// Crea una opció del desplegable.
async function crearOpcion(valor, texto) {
  try {
    const opcion = document.createElement('option');
    opcion.value = valor;
    opcion.textContent = texto;
    return opcion;
  } catch (error) {
    await mostrarError(error);
    return null;
  }
}

// Carrega les categories i manté "Totes" la primera.
async function cargarCategorias() {
  try {
    const categorias = await peticion(URL_CATEGORIES);
    if (!Array.isArray(categorias)) return;

    categoriaSelect.replaceChildren();
    const opcionTodas = await crearOpcion('', 'Totes');
    if (opcionTodas) categoriaSelect.appendChild(opcionTodas);

    for (const categoria of categorias) {
      const opcion = await crearOpcion(categoria, categoria);
      if (opcion) categoriaSelect.appendChild(opcion);
    }
  } catch (error) {
    await mostrarError(error);
  }
}

// Obté un acudit, amb categoria o sense.
async function getJoke(categoria) {
  try {
    const url = categoria
      ? `${URL_JOKE}?category=${encodeURIComponent(categoria)}`
      : URL_JOKE;
    return await peticion(url);
  } catch (error) {
    await mostrarError(error);
    return null;
  }
}

// Tradueix amb MyMemory i guarda el resultat en memòria cau.
async function translate(text) {
  let faPeticio = false;

  try {
    if (traduccions.has(text)) {
      return traduccions.get(text);
    }

    faPeticio = true;
    await mostrarCarga();

    const url = `${URL_TRANSLATE}?q=${encodeURIComponent(text)}`
      + `&langpair=en|ca&de=${encodeURIComponent(CORREU)}`;
    const respuesta = await fetch(url);
    if (!respuesta.ok) {
      throw new Error(`Resposta HTTP ${respuesta.status}`);
    }

    const dades = await respuesta.json();
    const traduccio = dades?.responseData?.translatedText;
    if (Number(dades?.responseStatus) !== 200
      || !traduccio
      || /MYMEMORY WARNING/i.test(traduccio)) {
      throw new Error('MyMemory no disponible');
    }

    traduccions.set(text, traduccio);
    return traduccio;
  } catch (error) {
    console.error(error);
    return null;
  } finally {
    if (faPeticio) {
      await ocultarCarga();
    }
  }
}

// Tria un estil original de meme per a cada acudit.
async function triarTemaMeme() {
  try {
    return TEMES_MEME[Math.floor(Math.random() * TEMES_MEME.length)];
  } catch (error) {
    await mostrarError(error);
    return TEMES_MEME[0];
  }
}

// Crea el fons de meme sense dependre d'imatges externes.
async function crearMedia(tema) {
  try {
    const media = document.createElement('div');
    media.className = `slide-media tema-${tema}`;
    media.setAttribute('aria-hidden', 'true');
    return media;
  } catch (error) {
    await mostrarError(error);
    return null;
  }
}

// Crea la icona de Chuck Norris que acompanya el meme.
async function crearIcona(url) {
  try {
    const img = document.createElement('img');
    img.className = 'icona-api';
    img.src = url;
    img.alt = 'Icona de Chuck Norris';
    img.loading = 'lazy';
    return img;
  } catch (error) {
    await mostrarError(error);
    return null;
  }
}

// Crea el text original ocult amb la seua etiqueta.
async function crearTextOriginal(original) {
  try {
    const contenidor = document.createElement('div');
    contenidor.className = 'text-original';
    contenidor.setAttribute('aria-hidden', 'true');

    const etiqueta = document.createElement('span');
    etiqueta.className = 'etiqueta-original';
    etiqueta.textContent = 'Original (EN)';

    const text = document.createElement('span');
    text.textContent = original;

    contenidor.append(etiqueta, text);
    return contenidor;
  } catch (error) {
    await mostrarError(error);
    return null;
  }
}

// Crea el botó que mostra o amaga l'original.
async function crearBotoOriginal(textOriginal) {
  try {
    const boto = document.createElement('button');
    boto.type = 'button';
    boto.className = 'boto-original';
    boto.textContent = 'Veure original';
    boto.setAttribute('aria-label', 'Veure text original en anglès');
    boto.setAttribute('aria-expanded', 'false');

    boto.addEventListener('click', async () => {
      try {
        await alternarOriginal(boto, textOriginal);
      } catch (error) {
        await mostrarError(error);
      }
    });

    return boto;
  } catch (error) {
    await mostrarError(error);
    return null;
  }
}

// Alterna la visibilitat del text en anglès.
async function alternarOriginal(boto, textOriginal) {
  try {
    const visible = textOriginal.classList.toggle('visible');
    boto.textContent = visible ? 'Amagar original' : 'Veure original';
    boto.setAttribute('aria-expanded', String(visible));
    boto.setAttribute('aria-label', visible
      ? 'Amagar text original en anglès'
      : 'Veure text original en anglès');
    textOriginal.setAttribute('aria-hidden', String(!visible));
  } catch (error) {
    await mostrarError(error);
  }
}

// Crea l'avis discret quan MyMemory falla.
async function crearAvis() {
  try {
    const avis = document.createElement('p');
    avis.className = 'avis-traduccio';
    avis.textContent = 'No s’ha pogut traduir (límit de MyMemory). Es mostra l’original.';
    return avis;
  } catch (error) {
    await mostrarError(error);
    return null;
  }
}

// Busca un element dins d'una diapositiva.
async function buscarFill(slide, className) {
  try {
    return Array.from(slide.children).find(
      (fill) => String(fill.className).split(' ').includes(className)
    ) ?? null;
  } catch (error) {
    await mostrarError(error);
    return null;
  }
}

// Crea l'indicador visible mentre es tradueix.
async function crearBadgeTraduccio() {
  try {
    const badge = document.createElement('span');
    badge.className = 'estat-traduccio';
    badge.textContent = 'Traduint…';
    badge.setAttribute('role', 'status');
    return badge;
  } catch (error) {
    await mostrarError(error);
    return null;
  }
}

// Crea una diapositiva completa amb text, imatge i original.
async function crearDiapositiva({ text, original, tema, icona, traduida, traduint }) {
  try {
    const slide = document.createElement('div');
    slide.className = 'slide';
    slide.setAttribute('data-original', original);
    if (!icona) slide.classList.add('sense-icona');

    const media = await crearMedia(tema);
    const parrafo = document.createElement('p');
    parrafo.className = traduint ? 'text-acudit traducint' : 'text-acudit';
    parrafo.textContent = text;

    const fills = [media, parrafo].filter(Boolean);

    if (icona) {
      const iconaElement = await crearIcona(icona);
      if (iconaElement) fills.push(iconaElement);
    }

    if (traduint) {
      const badge = await crearBadgeTraduccio();
      if (badge) fills.push(badge);
    } else if (traduida) {
      const textOriginal = await crearTextOriginal(original);
      if (textOriginal) fills.push(textOriginal);

      const boto = textOriginal ? await crearBotoOriginal(textOriginal) : null;
      if (boto) fills.push(boto);
    } else {
      const avis = await crearAvis();
      if (avis) fills.push(avis);
    }

    slide.append(...fills);
    return slide;
  } catch (error) {
    await mostrarError(error);
    return null;
  }
}

// Sustituïx l'original per la traducció quan arriba.
async function aplicarTraduccio(slide, original, traduccio) {
  try {
    const textElement = await buscarFill(slide, 'text-acudit');
    const badge = await buscarFill(slide, 'estat-traduccio');

    if (textElement) {
      textElement.classList.remove('traducint');
      if (traduccio !== null) {
        textElement.textContent = traduccio;
      }
    }

    if (badge) {
      badge.hidden = true;
    }

    if (traduccio !== null) {
      const textOriginal = await crearTextOriginal(original);
      if (textOriginal) slide.appendChild(textOriginal);

      const boto = textOriginal ? await crearBotoOriginal(textOriginal) : null;
      if (boto) slide.appendChild(boto);
      return true;
    }

    const avis = await crearAvis();
    if (avis) slide.appendChild(avis);
    return false;
  } catch (error) {
    await mostrarError(error);
    return false;
  }
}

// Mostra l'acudit de seguida i substitueix el text quan es tradueix.
async function addSlide(categoria, version = versionCarrusel) {
  try {
    await bloquejarControls(true);

    const chiste = await getJoke(categoria);
    if (!chiste || version !== versionCarrusel) return false;

    const original = chiste.value;
    const tema = await triarTemaMeme();
    const slide = await crearDiapositiva({
      text: original,
      original,
      tema,
      icona: chiste.icon_url,
      traduida: false,
      traduint: true
    });
    if (!slide || version !== versionCarrusel) return false;

    pista.appendChild(slide);
    await mostrarDiapositiva();

    const traduccio = await translate(original);
    if (version !== versionCarrusel) return true;

    await aplicarTraduccio(slide, original, traduccio);
    return true;
  } catch (error) {
    await mostrarError(error);
    return false;
  } finally {
    await bloquejarControls(false);
  }
}

// Carrega els acudits d'un en un per no saturar MyMemory.
async function cargarChistes(cantidad, categoria, version) {
  try {
    for (let i = 0; i < cantidad; i += 1) {
      if (version !== versionCarrusel) return;
      await addSlide(categoria, version);
    }
  } catch (error) {
    await mostrarError(error);
  }
}

// Buida el carrusel i torna a la primera diapositiva.
async function vaciarCarrusel() {
  try {
    versionCarrusel += 1;
    pista.replaceChildren();
    indiceActual = 0;
    await mostrarDiapositiva();
  } catch (error) {
    await mostrarError(error);
  }
  return versionCarrusel;
}

// Aplica el desplaçament i actualitza comptador i puntets.
async function mostrarDiapositiva() {
  try {
    const total = pista.children.length;
    if (total === 0) {
      indiceActual = 0;
      pista.style.transform = 'translateX(0)';
    } else {
      indiceActual = ((indiceActual % total) + total) % total;
      pista.style.transform = `translateX(-${indiceActual * 100}%)`;
    }
    await actualizarIndicadores();
  } catch (error) {
    await mostrarError(error);
  }
}

// Refresca el text "Acudit X de Y" i els puntets.
async function actualizarIndicadores() {
  try {
    const total = pista.children.length;
    indicador.textContent = total > 0
      ? `Acudit ${indiceActual + 1} de ${total}`
      : 'Acudit 0 de 0';

    puntos.replaceChildren();
    for (let i = 0; i < total; i += 1) {
      const punto = await crearPunto(i);
      if (punto) puntos.appendChild(punto);
    }
  } catch (error) {
    await mostrarError(error);
  }
}

// Crea un punt clicable que salta al seu acudit.
async function crearPunto(indice) {
  try {
    const punto = document.createElement('button');
    punto.type = 'button';
    punto.className = indice === indiceActual ? 'punto activo' : 'punto';
    punto.setAttribute('aria-label', `Ves a l’acudit ${indice + 1}`);
    if (indice === indiceActual) {
      punto.setAttribute('aria-current', 'true');
    }

    punto.addEventListener('click', async () => {
      try {
        await irA(indice);
      } catch (error) {
        await mostrarError(error);
      }
    });

    return punto;
  } catch (error) {
    await mostrarError(error);
    return null;
  }
}

// Avança a l'acudit següent de manera circular.
async function siguiente() {
  try {
    if (pista.children.length === 0) return;
    indiceActual += 1;
    await mostrarDiapositiva();
  } catch (error) {
    await mostrarError(error);
  }
}

// Torna a l'acudit anterior de manera circular.
async function anterior() {
  try {
    if (pista.children.length === 0) return;
    indiceActual -= 1;
    await mostrarDiapositiva();
  } catch (error) {
    await mostrarError(error);
  }
}

// Salta directament a un acudit des dels puntets.
async function irA(indice) {
  try {
    if (indice < 0 || indice >= pista.children.length) return;
    indiceActual = indice;
    await mostrarDiapositiva();
  } catch (error) {
    await mostrarError(error);
  }
}

// Evita usar les fletxes del teclat dins de controls del formulari.
async function esControl(elemento) {
  try {
    return Boolean(elemento && (
      elemento.tagName === 'SELECT'
      || elemento.tagName === 'INPUT'
      || elemento.tagName === 'TEXTAREA'
      || elemento.isContentEditable
    ));
  } catch (error) {
    await mostrarError(error);
    return false;
  }
}

// Enllaça els esdeveniments i fa la càrrega inicial.
async function inicializar() {
  try {
    categoriaSelect.addEventListener('change', async () => {
      try {
        const version = await vaciarCarrusel();
        await cargarChistes(TOTAL_INICIAL, categoriaSelect.value, version);
      } catch (error) {
        await mostrarError(error);
      }
    });

    botonMas.addEventListener('click', async () => {
      try {
        await addSlide(categoriaSelect.value);
      } catch (error) {
        await mostrarError(error);
      }
    });

    botonAnterior.addEventListener('click', async () => {
      try {
        await anterior();
      } catch (error) {
        await mostrarError(error);
      }
    });

    botonSiguiente.addEventListener('click', async () => {
      try {
        await siguiente();
      } catch (error) {
        await mostrarError(error);
      }
    });

    document.addEventListener('keydown', async (event) => {
      try {
        if (await esControl(event.target)) return;

        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          await anterior();
        }

        if (event.key === 'ArrowRight') {
          event.preventDefault();
          await siguiente();
        }
      } catch (error) {
        await mostrarError(error);
      }
    });

    viewport.addEventListener('touchstart', async (event) => {
      try {
        const toque = event.changedTouches[0];
        if (!toque) return;
        toqueInicioX = toque.clientX;
        toqueInicioY = toque.clientY;
      } catch (error) {
        await mostrarError(error);
      }
    }, { passive: true });

    viewport.addEventListener('touchend', async (event) => {
      try {
        const toque = event.changedTouches[0];
        if (!toque) return;

        const deltaX = toque.clientX - toqueInicioX;
        const deltaY = toque.clientY - toqueInicioY;
        if (Math.abs(deltaX) < 40 || Math.abs(deltaX) < Math.abs(deltaY)) return;

        if (deltaX < 0) {
          await siguiente();
        } else {
          await anterior();
        }
      } catch (error) {
        await mostrarError(error);
      }
    }, { passive: true });

    await cargarCategorias();
    await cargarChistes(TOTAL_INICIAL, categoriaSelect.value, versionCarrusel);
  } catch (error) {
    await mostrarError(error);
  }
}

(async () => {
  try {
    await inicializar();
  } catch (error) {
    await mostrarError(error);
  }
})();
