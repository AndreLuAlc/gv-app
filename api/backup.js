// Backup numa função só (o plano Hobby da Vercel aceita no máximo 12 funções).
// GET /api/backup = exportar; POST /api/backup = importar (substitui os dados).
import exportData from './_backup/export.js';
import importData from './_backup/import.js';

export default function handler(req, res) {
  return (req.method === 'GET' ? exportData : importData)(req, res);
}
