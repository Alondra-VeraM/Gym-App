import { apiRequest } from './api/client.js';
import { renderDashboard } from './modules/dashboard.js';
import { renderAthletes } from './modules/athletes.js';
import { renderExercises } from './modules/exercises.js';
import { renderMachines } from './modules/machines.js';

const VIEWS = {
  dashboard: { title: 'Dashboard', render: renderDashboard },
  athletes: { title: 'Atletas', render: renderAthletes },
  exercises: { title: 'Ejercicios', render: renderExercises },
  machines: { title: 'Máquinas', render: renderMachines },
};

const container = document.getElementById('view-container');
const titleEl = document.getElementById('view-title');
const statusEl = document.getElementById('api-status');

async function navigate(viewKey) {
  const view = VIEWS[viewKey] || VIEWS.dashboard;
  titleEl.textContent = view.title;

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewKey);
  });

  await view.render(container);
}

async function checkApiHealth() {
  try {
    const health = await apiRequest('/health');
    statusEl.textContent = health.supabaseConfigured
      ? 'API + Supabase OK'
      : 'API OK (Modo local)';
  } catch {
    statusEl.textContent = 'API desconectada';
  }
}

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => navigate(btn.dataset.view));
});

checkApiHealth();
navigate('dashboard');
