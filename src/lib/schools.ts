export const SCHOOLS = {
  unilag: {
    code: 'UNILAG',
    name: 'University of Lagos',
    city: 'Akoka, Lagos',
    areas: ['Akoka', 'Yaba', 'Bariga', 'Onike'],
    gates: ['Gate 2', 'Main Gate', 'DLI Gate'],
    averageRent: '₦250k - ₦650k/year',
  },
  ui: {
    code: 'UI',
    name: 'University of Ibadan',
    city: 'Ibadan, Oyo',
    areas: ['Agbowo', 'Ojoo', 'Sango', 'Bodija'],
    gates: ['Second Gate', 'Main Gate'],
    averageRent: '₦180k - ₦500k/year',
  },
  abu: {
    code: 'ABU',
    name: 'Ahmadu Bello University',
    city: 'Zaria, Kaduna',
    areas: ['Samaru', 'Kongo', 'PZ', 'Hayin Dogo'],
    gates: ['Samaru Gate', 'Kongo Gate'],
    averageRent: '₦100k - ₦350k/year',
  },
  oau: {
    code: 'OAU',
    name: 'Obafemi Awolowo University',
    city: 'Ile-Ife, Osun',
    areas: ['Mayfair', 'Parakin', 'Asherifa', 'Lagere'],
    gates: ['Main Gate', 'Road 1 Gate'],
    averageRent: '₦150k - ₦450k/year',
  },
  unn: {
    code: 'UNN',
    name: 'University of Nigeria, Nsukka',
    city: 'Nsukka, Enugu',
    areas: ['Odenigwe', 'Hilltop', 'Behind Flat', 'Odim'],
    gates: ['Main Gate', 'Odenigwe Gate'],
    averageRent: '₦120k - ₦400k/year',
  },
} as const

export type SchoolSlug = keyof typeof SCHOOLS
