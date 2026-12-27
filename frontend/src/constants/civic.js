export const STATUS_META = {
  open: { label: 'Open', color: '#F59E0B', textClass: 'text-slate-900' },
  in_progress: { label: 'In Progress', color: '#3B82F6', textClass: 'text-white' },
  awaiting_confirmation: {
    label: 'Awaiting Confirmation',
    color: '#8B5CF6',
    textClass: 'text-white',
  },
  escalated: { label: 'Escalated', color: '#DC2626', textClass: 'text-white' },
  closed: { label: 'Closed', color: '#16A34A', textClass: 'text-white' },
};

export const CATEGORIES = [
  'Pothole / road damage',
  'Garbage / waste',
  'Waterlogging / drainage',
  'Streetlight outage',
  'Water supply / leakage',
  'Broken footpath / encroachment',
  'Fallen tree / debris',
  'Stray / injured animal',
];

export const WARDS = [
  { code: 'A', name: 'Colaba / Fort' },
  { code: 'B', name: 'Dongri / Masjid Bunder' },
  { code: 'C', name: 'Marine Lines / Bhuleshwar' },
  { code: 'D', name: 'Grant Road / Malabar Hill' },
  { code: 'E', name: 'Byculla / Mazgaon' },
  { code: 'F/N', name: 'Matunga / Sion' },
  { code: 'F/S', name: 'Parel / Sewri' },
  { code: 'G/N', name: 'Dadar / Mahim' },
  { code: 'G/S', name: 'Worli / Lower Parel' },
  { code: 'H/E', name: 'Santacruz East / Bandra East' },
  { code: 'H/W', name: 'Bandra West / Khar' },
  { code: 'K/E', name: 'Andheri East / Vile Parle East' },
  { code: 'K/W', name: 'Andheri West / Juhu' },
  { code: 'L', name: 'Kurla' },
  { code: 'M/E', name: 'Chembur East / Mankhurd' },
  { code: 'M/W', name: 'Chembur West / Tilak Nagar' },
  { code: 'N', name: 'Ghatkopar / Vikhroli' },
  { code: 'P/N', name: 'Malad' },
  { code: 'P/S', name: 'Goregaon' },
  { code: 'R/C', name: 'Borivali' },
  { code: 'R/N', name: 'Dahisar' },
  { code: 'R/S', name: 'Kandivali' },
  { code: 'S', name: 'Bhandup / Powai' },
  { code: 'T', name: 'Mulund' },
];
