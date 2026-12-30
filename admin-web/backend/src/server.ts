import { createApp } from './app';
import { env } from './config/env';
import { initWhatsApp } from './services/whatsapp.service';

const app = createApp();

app.listen(env.port, () => {
  console.log(`GymVett API escuchando en http://localhost:${env.port}`);
  void initWhatsApp();
});
