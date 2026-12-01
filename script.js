// Claves para persistencia y referencia a elementos DOM
const STORAGE_KEY = 'reddit_lanes_list';
const lanesContainer = document.getElementById('lanes-container');
const modal = document.getElementById('modal');
const openModalBtn = document.getElementById('open-modal-btn');
const closeModalBtn = document.getElementById('close-modal-btn');
const addSubredditForm = document.getElementById('add-subreddit-form');
const subredditInput = document.getElementById('subreddit-input');
const errorMessage = document.getElementById('error-message');

// Lee los carriles guardados; si el dato está dañado, usa los iniciales
function loadLanes() {
  const defaults = ['learnprogramming', 'javascript'];
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved.filter(n => typeof n === 'string') : defaults;
  } catch {
    return defaults;
  }
}

let activeSubreddits = loadLanes();

// Inicialización de la aplicación al cargar el DOM
document.addEventListener('DOMContentLoaded', () => {
  renderAllLanes();
});

// Función para guardar los subreddits actuales en localStorage
function saveLanesToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(activeSubreddits));
}

// Abre la ventana modal para ingresar un nuevo carril
openModalBtn.addEventListener('click', () => {
  subredditInput.value = '';
  errorMessage.classList.add('hidden');
  modal.classList.remove('hidden');
});

// Cierra el modal
closeModalBtn.addEventListener('click', () => {
  modal.classList.add('hidden');
});

// Evento de envío del formulario para agregar carril
addSubredditForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = subredditInput.value.trim().toLowerCase().replace(/^\/?r\//, '');
  const submitBtn = addSubredditForm.querySelector('[type="submit"]');
  errorMessage.classList.add('hidden');

  if (!/^[a-z0-9_]{2,21}$/.test(name)) {
    showError('Escribe un nombre válido (letras, números o _).');
    return;
  }
  if (activeSubreddits.includes(name)) {
    showError('El subreddit ya existe en la lista.');
    return;
  }

  submitBtn.disabled = true; // evita envíos dobles
  submitBtn.textContent = 'Verificando...';
  try {
    await getPosts(name); // lanza un error con el motivo si falla
    if (modal.classList.contains('hidden')) return; // el usuario cerró la ventana
    activeSubreddits.push(name);
    saveLanesToStorage();
    renderLane(name);
    modal.classList.add('hidden');
  } catch (error) {
    showError(error.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Buscar y Agregar';
  }
});

// Muestra el mensaje de error dentro del modal
function showError(msg) {
  errorMessage.textContent = msg;
  errorMessage.classList.remove('hidden');
}

// Carga e imprime todos los carriles guardados al inicio
function renderAllLanes() {
  lanesContainer.innerHTML = '';
  activeSubreddits.forEach(subreddit => {
    renderLane(subreddit);
  });
}

// Construye la estructura visual HTML de un carril individual
function renderLane(subreddit) {
  const laneEl = document.createElement('section');
  laneEl.className = 'lane';
  laneEl.id = `lane-${subreddit}`;

  laneEl.innerHTML = `
    <header class="lane-header">
      <h2></h2>
      <button class="options-btn" title="Opciones">&vellip;</button>
      <div class="dropdown-menu hidden">
        <button class="refresh-btn">Refresh</button>
        <button class="delete-btn">Delete</button>
      </div>
    </header>
    <div class="posts-list">
      <div class="state-info">Cargando publicaciones...</div>
    </div>
  `;

  laneEl.querySelector('h2').textContent = `/r/${subreddit}`;
  lanesContainer.appendChild(laneEl);

  // Configura los menúes desplegables y eventos del carril
  setupLaneEvents(laneEl, subreddit);

  // Trae los datos de las publicaciones
  fetchSubredditPosts(subreddit, laneEl.querySelector('.posts-list'));
}

// Gestiona eventos del menú desplegable, refrescar y eliminar carril
function setupLaneEvents(laneEl, subreddit) {
  const optionsBtn = laneEl.querySelector('.options-btn');
  const dropdown = laneEl.querySelector('.dropdown-menu');
  const refreshBtn = laneEl.querySelector('.refresh-btn');
  const deleteBtn = laneEl.querySelector('.delete-btn');

  // Alterna la visibilidad del menú de opciones
  optionsBtn.addEventListener('click', () => {
    dropdown.classList.toggle('hidden');
  });

  // Evento de refrescar publicaciones del carril
  refreshBtn.addEventListener('click', () => {
    dropdown.classList.add('hidden');
    const postsList = laneEl.querySelector('.posts-list');
    postsList.innerHTML = '<div class="state-info">Actualizando...</div>';
    fetchSubredditPosts(subreddit, postsList);
  });

  // Evento para eliminar carril
  deleteBtn.addEventListener('click', () => {
    activeSubreddits = activeSubreddits.filter(item => item !== subreddit);
    saveLanesToStorage();
    laneEl.remove();
  });
}

// Pide las publicaciones al servicio y las dibuja
async function fetchSubredditPosts(subreddit, postsContainer) {
  try {
    const posts = await getPosts(subreddit);

    if (posts.length === 0) {
      postsContainer.replaceChildren(createElement('div', 'state-info', 'No hay publicaciones disponibles.'));
      return;
    }

    postsContainer.replaceChildren(...posts.map(post => {
      const card = createElement('a', 'post-card');
      card.href = post.url;
      card.target = '_blank';
      card.rel = 'noopener noreferrer';

      const info = createElement('div', 'post-info');
      info.append(
        createElement('div', 'post-title', post.titulo),
        createElement('div', 'post-author', `Publicado por u/${post.autor}`)
      );
      card.append(createElement('div', 'votes-count', `⇑ ${post.votos}`), info);
      return card;
    }));
  } catch (error) {
    postsContainer.replaceChildren(createElement('div', 'state-info error-message', error.message));
  }
}

// Crea un elemento usando textContent, que no interpreta HTML
function createElement(tag, className, text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}
