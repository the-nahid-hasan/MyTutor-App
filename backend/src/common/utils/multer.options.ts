import multer from 'multer';
import { mkdirSync } from 'fs';
import { randomUUID } from 'crypto';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';

export const imageFileFilter = (
  _req: any,
  file: Express.Multer.File,
  callback: (error: Error | null, acceptFile: boolean) => void,
) => {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedMimes.includes(file.mimetype)) {
    callback(null, true);
  } else {
    callback(
      new Error('Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed.'),
      false,
    );
  }
};

export function multerDiskOptions(subdir?: string): MulterOptions {
  const destination = subdir ? `uploads/${subdir}` : 'uploads';
  mkdirSync(destination, { recursive: true });
  return {
    storage: multer.diskStorage({
      destination: (
        _req: any,
        _file: Express.Multer.File,
        cb: (error: Error | null, destination: string) => void,
      ) => cb(null, destination),
      filename: (
        _req: any,
        file: Express.Multer.File,
        cb: (error: Error | null, filename: string) => void,
      ) => {
        const ext = require('path').extname(file.originalname || '');
        cb(null, `${Date.now()}-${randomUUID()}${ext}`);
      },
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: imageFileFilter,
  };
}
