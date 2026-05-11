import { Request, Response } from 'express'

export async function uploadPhotos(req: Request, res: Response) {
  try {
    const files = req.files as Express.Multer.File[]
    if (!files || files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' })
    }
    const urls = files.map((f: any) => f.path)
    res.json({ urls })
  } catch {
    res.status(500).json({ message: 'Upload failed' })
  }
}
