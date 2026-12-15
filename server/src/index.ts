import { env } from './config/env.js';
import { buildServerApp } from './app.js';

const { app } = buildServerApp();

app.listen(env.port, () => {
  console.log(`WorkConnect API server listening on http://localhost:${env.port}`);
  console.log(
    `Telegram Admin Bot: ${
      env.telegramBotToken && env.telegramAdminChatId ? 'CONFIGURED' : 'DRY_RUN (set server/.env)'
    }`
  );
});
