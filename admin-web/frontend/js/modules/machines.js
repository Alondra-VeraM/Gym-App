import { apiRequest } from '../api/client.js';

export async function renderMachines(container) {
  try {
    const { machines = [] } = await apiRequest('/catalog/machines');
    container.innerHTML = `
      <div class="card-grid">
        ${machines
          .map(
            (m) => `
          <div class="card">
            <h3>${m.zona}</h3>
            <p style="font-size:1.1rem;">${m.nombre}</p>
          </div>`,
          )
          .join('')}
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="card"><p style="font-size:1rem;">${err.message}</p></div>`;
  }
}
