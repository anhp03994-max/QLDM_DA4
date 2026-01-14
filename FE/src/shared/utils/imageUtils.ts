import apiClient from '@/core/api/client';

const backendBaseUrl = apiClient.defaults.baseURL?.replace('/api', '') || '';

/**
 * Normalizes image URL to ensure proper formatting
 * @param imagePath - The image path from API (can be with or without leading slash)
 * @returns Properly formatted image URL
 */
export const normalizeImageUrl = (imagePath: string | undefined | null): string => {
  if (!imagePath) return '';
  
  // If it's already a full URL, return as is
  if (imagePath.startsWith('http')) {
    return imagePath;
  }
  
  // If it starts with '/', just append to backendBaseUrl
  if (imagePath.startsWith('/')) {
    return `${backendBaseUrl}${imagePath}`;
  }
  
  // Otherwise, add '/' between backendBaseUrl and imagePath
  return `${backendBaseUrl}/${imagePath}`;
};

/**
 * Gets the first image from an array or string
 * @param images - Can be string, string array, or undefined
 * @returns The first image path or empty string
 */
export const getFirstImage = (images: string | string[] | undefined): string => {
  if (!images) return '';
  
  if (Array.isArray(images)) {
    return images[0] || '';
  }
  
  // If it's a string, check if it's a JSON array
  if (typeof images === 'string' && images.startsWith('[') && images.endsWith(']')) {
    try {
      const parsedImages = JSON.parse(images);
      if (Array.isArray(parsedImages)) {
        return parsedImages[0] || '';
      }
    } catch (e) {
      // If parsing fails, return the original string
      return images;
    }
  }
  
  return images;
};

/**
 * Gets the first image and normalizes its URL
 * @param images - Can be string, string array, or undefined
 * @returns Properly formatted image URL
 */
export const getFirstImageUrl = (images: string | string[] | undefined): string => {
  const firstImage = getFirstImage(images);
  return normalizeImageUrl(firstImage);
};