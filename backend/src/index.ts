import 'dotenv/config';
import { createServer } from './infrastructure/web/server';

const PORT = process.env.PORT ?? 3001;

const app = createServer();

app.listen(PORT, () => {
  console.log(`🚀 LeadScout API corriendo en http://localhost:${PORT}`);
});
