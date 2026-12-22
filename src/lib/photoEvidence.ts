import type { PhotoArea } from '../../server/src/utils/photoEvidence'
export { photoEvidence, photoPoints, photoAreas as areaKeys, type PhotoArea } from '../../server/src/utils/photoEvidence'

export const areas: Record<PhotoArea, string> = {
  bedroom: 'Bedroom',
  bathroom: 'Bathroom',
  kitchen: 'Kitchen',
  entrance: 'Compound / entrance',
  water_source: 'Water source',
  meter: 'Meter / power',
}

export interface Scan {
  provider: string
  evidence?: { photo: number; detected: string[] }[]
}
