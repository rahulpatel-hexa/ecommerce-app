import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env';

export const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
const PRODUCT_IMAGES_DIR = path.join(UPLOADS_ROOT, 'products');

export const saveProductImage = async (buffer: Buffer, ext: string): Promise<string> => {
  await mkdir(PRODUCT_IMAGES_DIR, { recursive: true });

  const key = `${randomUUID()}.${ext}`;
  await writeFile(path.join(PRODUCT_IMAGES_DIR, key), buffer);

  return key;
};

export const deleteProductImage = async (key: string): Promise<void> => {
  try {
    await unlink(path.join(PRODUCT_IMAGES_DIR, key));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw error;
    }
  }
};

export const getProductImageUrl = (key: string): string => `${env.APP_URL}/uploads/products/${key}`;
