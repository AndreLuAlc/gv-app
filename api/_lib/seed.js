// Clientes iniciais (transcritos do painel "Implantação KMM5: Status por Etapa", 25/11/2026).
const BASE = [
  ['Dispan - Tupan', 'iniciacao', { etapa: 'BBP' }], ['PHD', 'iniciacao', { etapa: 'BBP' }],
  ['RN - Rodoneri', 'iniciacao', { etapa: 'BBP' }], ['Rapido Figueiredo', 'iniciacao', { etapa: 'BBP' }],
  ['Viveo', 'iniciacao', { etapa: 'ASIS' }], ['R2 Transportes', 'iniciacao', { etapa: 'BBP' }],
  ['Zamed', 'onda1', { etapa: 'Pré-Golive', gl: '2026-12-15' }], ['Simarelli', 'onda1', { etapa: 'Logística', gl: '2027-04-01' }],
  ['Movere - Herval', 'onda1', { etapa: 'Logística', gl: '2027-01-04' }], ['Alicon', 'onda1', { etapa: 'Cadastros' }],
  ['DCAN', 'golive', { gl: '2026-11-09' }],
  ['Rio Log', 'onda2', { gl: '2026-10-05', o2: '2026-11-18' }],
  ['Cumpra', 'onda3', { gl: '2026-11-09', o3: '2026-11-26' }], ['União Multi', 'onda3', { gl: '2026-10-26', o3: '2026-11-26' }],
  ['Norcoast', 'cabotagem', { etapa: 'Em implantação', inicio: '2026-01-08', lider: 'Haniel' }],
  ['MercosulLine', 'cabotagem', { etapa: 'Em implantação', inicio: '2026-07-06', lider: 'Haniel' }],
  ['MRS', 'cabotagem', { etapa: 'Em implantação', inicio: '2026-08-20', lider: 'Haniel' }],
  ['Tiriva', 'semtep', { gl: '2025-05-26', o2: '2026-07-17', o3: '2026-07-03' }],
  ['Horizonte', 'semtep', { gl: '2025-09-01', o2ok: true, o3ok: true }],
  ['Martinelli', 'semtep', { gl: '2025-10-06', o2ok: true, o3ok: true }],
  ['FSJ', 'semtep', { gl: '2025-11-01', o2: '2025-10-13', o3ok: true }],
  ['Fat Log', 'semtep', { gl: '2026-06-23', o2: '2026-09-11', o3: '2026-08-28' }],
  ['Letrans', 'semtep', { gl: '2026-09-08', o2: '2026-11-06', o3: '2026-10-05' }],
  ['Ribeiro', 'semtep', { gl: '2026-09-21', o2: '2026-10-23', o3: '2026-10-30' }],
  ['Gallotti', 'semtep', { gl: '2026-09-28', o2: '2026-10-30', o3: '2026-11-13' }],
  ['Verdes Campos', 'semtep', { gl: '2026-10-05', o2: '2026-11-13', o3: '2026-10-30' }],
  ['SEDA', 'congelado', { motivo: 'Inventário, SIPROQUIM, GNRE' }],
  ['Ouro Branco', 'congelado', { motivo: 'Acerto Viagem', churn: true }],
  ['Mr Brasil', 'congelado', {}]
];

const MARCOS = [['p', 0, 7, 's6_0'], ['c', 15, 15, 's6_1'], ['t', 21, 21, 's6_2']];
const iso = d => d.toISOString().slice(0, 10);
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export function seedRows() {
  const today = iso(new Date());
  return BASE.map(([nome, col, extra], i) => {
    const data = Object.assign({ nome, col, produto: 'KMM5', marcos: {}, check: {} }, extra);
    if (data.gl) {
      const gl = new Date(data.gl + 'T00:00:00Z');
      const days = Math.round((new Date(today + 'T00:00:00Z') - gl) / 86400000);
      for (const [k, ini, off, chk] of MARCOS) {
        if (days >= ini) {
          const ref = iso(new Date(gl.getTime() + off * 86400000));
          data.marcos[k] = { on: true, data: ref < today ? ref : today };
          data.check[chk] = 'sim';
        }
      }
    }
    return { id: 'seed-' + slug(nome), pos: (i + 1) * 1000, data };
  });
}
