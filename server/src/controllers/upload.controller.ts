import { AuthRequest } from '../middleware/auth'
import { Response } from 'express'
import { analyzeUploadedPhotos } from '../services/ai-proof.service'

export async function uploadPhotos(req: AuthRequest, res: Response) {
  try {
    const files = req.files as Express.Multer.File[]
    if (!files || files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' })
    }
    const urls = files.map((f: any) => f.path)
    if (req.body?.media === 'tour') return res.json({ urls })
    const ai_proof = await analyzeUploadedPhotos(urls, req.user!.id)
    res.json({ urls, ai_proof })
  } catch (err) {
    console.error('[upload] photo upload failed:', err)
    res.status(500).json({ message: 'Upload failed' })
  }
}
