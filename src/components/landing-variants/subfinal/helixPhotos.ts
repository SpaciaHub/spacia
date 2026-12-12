import { MO_ROOMS } from '../moment/content'

// Same URL next/image builds for a 640px wide copy at quality 75 (the default allowed quality). The spiral draws photos into a 640px canvas.
export function helixPhotoUrl(src: string) {
  return `/_next/image?url=${encodeURIComponent(src)}&w=640&q=75`
}

export const HELIX_PHOTO_URLS = MO_ROOMS.map((r) => helixPhotoUrl(r.photo))
