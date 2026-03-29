import express from 'express';
import { ALL_LAPTOPS, filterAndRankLaptops } from './src/data/laptopsData';

const app = express();
app.use(express.json());

app.post('/api/search', (req, res) => {
  const filters = req.body ?? {};

  const {
    budgetMin = 20000,
    budgetMax = 150000,
    usage = 'General',
    brand = 'Any',
    ram = 'Any',
    gpu = 'Any',
    portability = 3,
  } = filters;

  console.log('[/api/search] Filters received:', { budgetMin, budgetMax, usage, brand, ram, gpu, portability });

  const brandClean = (brand as string).replace(' ⭐', '');
  const results = filterAndRankLaptops(budgetMin, budgetMax, usage, brandClean, ram, gpu, portability);

  console.log(`[/api/search] Returning ${results.length} results`);

  res.json(results);
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`[API Server] Listening on http://localhost:${PORT}`);
});
