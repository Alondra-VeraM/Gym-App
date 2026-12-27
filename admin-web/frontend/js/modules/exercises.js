import { apiRequest } from '../api/client.js';

export async function renderExercises(container) {
  try {
    const { exercises = [] } = await apiRequest('/catalog/exercises');
    container.innerHTML = `
      <div class="card-grid">
        ${exercises
          .map(
            (ex) => `
          <div class="card">
            <h3>${ex.musculo} · ${ex.dificultad}</h3>
            <p style="font-size:1.1rem;">${ex.nombre}</p>
          </div>`,
          )
          .join('')}
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="card"><p style="font-size:1rem;">${err.message}</p></div>`;
  }
}
