// Small, reproducible behaviour check. Each campaign has two example reviews,
// one unseen related preview and two unrelated or protected controls.
import { initialState } from '../src/store.js';
import { recordReview, reviewRows } from '../src/review.js';

const cases = [
  [
    'Monthly community bulletin downtown property listings open viewing Saturday',
    'Downtown property listings monthly bulletin open viewing Sunday',
    'Weekly downtown property listings open viewing this Friday',
    'Community bulletin public library volunteer programme and opening hours',
    'Order confirmation for downtown property listings open viewing Saturday'
  ],
  [
    'Siaran buletin komuniti bulanan bengkel perniagaan jualan rangkaian baharu',
    'Buletin komuniti bengkel perniagaan jualan rangkaian bulanan terkini',
    'Bengkel perniagaan jualan rangkaian buletin komuniti mingguan',
    'Berita komuniti aktiviti gotong royong taman setempat',
    'Resit bayaran bengkel perniagaan jualan rangkaian komuniti bulanan'
  ],
  [
    'General service update directory listing renewal annual membership reminder',
    'Annual membership reminder service directory listing renewal notice',
    'Directory listing renewal annual membership reminder for local businesses',
    'General service update maintenance window for campus directory',
    'Payment receipt directory listing renewal annual membership reminder'
  ],
  [
    'Maklumat acara tahunan pameran hartanah pelaburan kediaman hujung minggu',
    'Pameran hartanah pelaburan kediaman hujung minggu maklumat acara terkini',
    'Jemputan pameran hartanah pelaburan kediaman hujung minggu ini',
    'Maklumat umum acara tahunan sukan universiti dan jadual latihan',
    'Kod pengesahan pameran hartanah pelaburan kediaman hujung minggu'
  ]
];

export function evaluate() {
  return cases.map(([a,b,...subjects]) => {
    const state = initialState();
    const row = (subject,i) => ({subject,id:String(i),sender:'sender'+i+'@example.org'});
    for (const [i,subject] of [a,b].entries()) recordReview(state,'demo',row(subject,i+3),'other','filter');
    const rows = subjects.map(row);
    const on = reviewRows(state,'demo',rows);
    state.personalPaused.demo = true;
    const off = reviewRows(state,'demo',rows);
    return {
      baseline:off[0].suggested, personalised:on[0].suggested,
      matches:on[0].matches, controlMatches:on.slice(1).filter(r => r.matches).length
    };
  });
}
if (import.meta.main) console.table(evaluate());
