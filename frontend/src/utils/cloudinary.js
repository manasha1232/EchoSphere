import api from './api';

/**
 * Upload a file directly to Cloudinary using a signed upload.
 * @param {File} file
 * @param {'avatar'|'file'} type
 * @param {Function} onProgress
 * @returns {{ url, publicId, mimeType, size, name }}
 */
export async function uploadToCloudinary(file, type = 'file', onProgress) {
  // 1. Get signed params from our backend
  const endpoint = type === 'avatar' ? '/files/avatar-params' : '/files/upload-params';
  const { data: params } = await api.get(endpoint);

  // 2. Upload directly to Cloudinary
  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', params.api_key);
  formData.append('timestamp', params.timestamp);
  formData.append('signature', params.signature);
  formData.append('folder', params.folder);

  const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${params.cloud_name}/auto/upload`;

  const response = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', cloudinaryUrl);

    if (onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
      };
    }

    xhr.onload = () => {
      if (xhr.status === 200) {
        resolve(JSON.parse(xhr.responseText));
      } else {
        reject(new Error(`Upload failed: ${xhr.statusText}`));
      }
    };
    xhr.onerror = () => reject(new Error('Upload failed'));
    xhr.send(formData);
  });

  return {
    url: response.secure_url,
    publicId: response.public_id,
    mimeType: file.type,
    size: file.size,
    name: file.name,
    width: response.width,
    height: response.height,
  };
}

export function isImageFile(mimeType) {
  return mimeType?.startsWith('image/');
}

export function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}
