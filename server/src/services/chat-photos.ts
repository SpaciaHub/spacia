import sharp from 'sharp'
import cloudinary from '../config/cloudinary'

export async function normalizeChatPhoto(file: Express.Multer.File) {
  const image = sharp(file.buffer, { limitInputPixels: 40_000_000, failOn: 'warning' })
  const meta = await image.metadata()
  if (!['jpeg', 'png', 'webp'].includes(meta.format ?? '') || (meta.pages ?? 1) > 1) {
    throw new Error('Unsupported photo')
  }
  // Decode and re-encode before storage or AI analysis; strip location and other EXIF.
  return image.rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#ffffff' }).jpeg({ quality: 80 }).toBuffer()
}

function asset(id: string) {
  return 'spacia/chat/' + id
}

export function storeChatPhoto(id: string, data: Buffer) {
  return new Promise<void>((resolve, reject) => {
    cloudinary.uploader.upload_stream({
      resource_type: 'image', type: 'authenticated', public_id: asset(id),
      overwrite: false, timeout: 30000,
    }, (error, result) => {
      if (error || !result || result.type !== 'authenticated' || result.public_id !== asset(id)) {
        reject(new Error('Private storage failed'))
      } else resolve()
    }).end(data)
  })
}

export async function discardChatPhotos(ids: string[]) {
  await Promise.all(ids.map(async id => {
    try {
      await cloudinary.uploader.destroy(asset(id), { type: 'authenticated', resource_type: 'image', invalidate: true })
    } catch {
      console.warn('[chat] Could not clean up a failed upload')
    }
  }))
}

// Never redirect to Cloudinary or expose reusable signed URLs to browsers.
export async function readChatPhoto(id: string, preview: boolean) {
  const url = cloudinary.url(asset(id), {
    type: 'authenticated', secure: true, sign_url: true, format: 'jpg',
    ...(preview ? { width: 480, height: 480, crop: 'limit' } : {}),
  })
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/jpeg')) {
    throw new Error('Photo unavailable')
  }
  return Buffer.from(await response.arrayBuffer())
}
