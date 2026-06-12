import { Request, Response } from 'express'
import { analyzeUploadedPhotos } from '../services/ai-proof.service'

export async function uploadPhotos(req: Request, res: Response) {
  try {
    const files = req.files as Express.Multer.File[]
    if (!files || files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' })
    }
    const urls = files.map((f: any) => f.path)
    const ai_proof = await analyzeUploadedPhotos(urls)
    res.json({ urls, ai_proof })
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    console.error('[upload] photo upload failed:', err)
    res.status(500).json({ message: 'Upload failed', detail })
  }
}
