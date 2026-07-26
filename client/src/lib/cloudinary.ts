import imageCompression from 'browser-image-compression';
import { isOffline, saveLocalImage, localImageMap } from './offline-db';

// Cloudinary configuration
const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

// Compression options for product images
const compressionOptions = {
  maxSizeMB: 0.5, // Compress to max 500KB
  maxWidthOrHeight: 1200, // Max dimension
  useWebWorker: true,
  fileType: 'image/jpeg' as const,
};

/**
 * Compress an image file using browser-image-compression
 */
export async function compressImage(file: File): Promise<File> {
  try {
    const compressedFile = await imageCompression(file, compressionOptions);
    console.log(`Compressed: ${(file.size / 1024).toFixed(0)}KB -> ${(compressedFile.size / 1024).toFixed(0)}KB`);
    return compressedFile;
  } catch (error) {
    console.error('Image compression failed:', error);
    throw error;
  }
}

/**
 * Upload an image to Cloudinary
 */
export async function uploadToCloudinary(file: File, folder: string = 'product-images'): Promise<string> {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error('Cloudinary configuration missing. Please set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', folder);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to upload image to Cloudinary');
  }

  const data = await response.json();
  return data.secure_url;
}

/**
 * Get optimized Cloudinary URL with auto format and quality
 * This serves WebP/AVIF automatically based on browser support
 */
export function getOptimizedImageUrl(url: string | null | undefined, options?: {
  width?: number;
  height?: number;
  quality?: 'auto' | 'auto:low' | 'auto:eco' | 'auto:good' | 'auto:best';
}): string {
  if (!url) {
    return 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400'; // Default fallback image
  }

  // Intercept offline local image references
  if (url.startsWith('local-image://')) {
    const cachedUrl = localImageMap.get(url);
    if (cachedUrl) {
      return cachedUrl;
    }
    // Temporary fallback while loading
    return 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400';
  }

  if (!url.includes('cloudinary.com')) {
    return url; // Return as-is if not a Cloudinary URL
  }

  const { width, height, quality = 'auto' } = options || {};
  
  // Build transformation string
  const transforms: string[] = ['f_auto', `q_${quality}`];
  
  if (width) transforms.push(`w_${width}`);
  if (height) transforms.push(`h_${height}`);
  if (width || height) transforms.push('c_fill'); // Crop to fill dimensions
  
  const transformString = transforms.join(',');
  
  // Insert transformations into URL
  // Cloudinary URL format: https://res.cloudinary.com/{cloud_name}/image/upload/{transformations}/{public_id}
  return url.replace('/image/upload/', `/image/upload/${transformString}/`);
}

/**
 * Compress and upload a product image
 * This is the main function to use for product image uploads
 */
export async function uploadProductImage(
  file: File, 
  restaurantId: string
): Promise<string> {
  // Step 1: Compress the image
  const compressedFile = await compressImage(file);
  
  // Step 2: Handle Offline Mode
  if (isOffline()) {
    const id = self.crypto.randomUUID();
    // Save blob in IndexedDB
    await saveLocalImage(id, compressedFile);
    return `local-image://${id}`;
  }

  // Step 3: Upload to Cloudinary
  const folder = `product-images/${restaurantId}`;
  return uploadToCloudinary(compressedFile, folder);
}
