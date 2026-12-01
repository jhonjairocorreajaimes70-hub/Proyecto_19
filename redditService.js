// Fuente de datos SIMULADA (datos.json) con una estructura parecida a la de Reddit.
// Para usar una fuente autorizada, cambia solo este archivo.

// Devuelve una promesa con [{ titulo, autor, votos, url }]
async function getPosts(subreddit) {
  // Pausa artificial para que se alcance a ver el estado de carga
  await new Promise(resolve => setTimeout(resolve, 700));

  if (!navigator.onLine) {
    throw new Error('No hay conexión. Intenta de nuevo.');
  }

  let datos;
  try {
    const respuesta = await fetch('datos.json', { cache: 'no-store' });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    datos = await respuesta.json();
  } catch {
    throw new Error('No se pudieron cargar los datos. Abre el proyecto con un servidor (por ejemplo, Live Server).');
  }

  if (!Object.hasOwn(datos, subreddit)) {
    throw new Error(`El subreddit r/${subreddit} no existe en los datos simulados.`);
  }

  return datos[subreddit].data.children.map(({ data }) => ({
    titulo: data.title,
    autor: data.author,
    votos: data.score,
    url: `https://www.reddit.com${data.permalink}`
  }));
}
