import { apiRequest } from '../api/client.js';

export async function renderDashboard(container) {
  let routinesCount = '—';
  let exercisesCount = '—';

  try {
    const [routinesData, exercisesData] = await Promise.all([
      apiRequest('/routines/official'),
      apiRequest('/catalog/exercises'),
    ]);
    routinesCount = routinesData.routines?.length ?? 0;
    exercisesCount = exercisesData.exercises?.length ?? 0;
  } catch {
    // Mantiene estado inicial si el backend no está levantado aún
  }

  container.innerHTML = `
    <div class="card-grid">
      <div class="card"><h3>Rutinas Oficiales</h3><p>${routinesCount}</p></div>
      <div class="card"><h3>Ejercicios en Catálogo</h3><p>${exercisesCount}</p></div>
      <div class="card"><h3>Atletas Activos</h3><p>Pendiente Supabase</p></div>
    </div>
  `;
}
