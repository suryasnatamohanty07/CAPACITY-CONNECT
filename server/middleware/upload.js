const path = require('path');
const fs = require('fs');
const multer = require('multer');
const crypto = require('crypto');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set([
  // Images
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  // Documents
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  // Video
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.pdf',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
  '.txt',
  '.mp4',
  '.webm',
  '.mov',
]);

const maxMb = Number(process.env.MAX_FILE_SIZE_MB || 25);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    cb(null, safeName);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_MIME_TYPES.has(file.mimetype) && ALLOWED_EXTENSIONS.has(ext)) {
    return cb(null, true);
  }
  const err = new Error(
    `Unsupported file type (${ext || file.mimetype}). Allowed: images, PDF, DOC/DOCX, PPT/PPTX, TXT, MP4/WEBM/MOV.`
  );
  err.statusCode = 400;
  return cb(err, false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxMb * 1024 * 1024,
  },
});

const persistUploadedFile = async (file, folder = 'capacity-connect') => {
  if (!file) return null;

  if (isCloudinaryConfigured()) {
    try {
      const resourceType = file.mimetype.startsWith('video/')
        ? 'video'
        : file.mimetype.startsWith('image/')
          ? 'image'
          : 'raw';

      const result = await cloudinary.uploader.upload(file.path, {
        folder,
        resource_type: resourceType,
        use_filename: true,
        unique_filename: true,
      });

      // Remove temporary local copy after successful cloud upload
      fs.unlink(file.path, () => {});

      return {
        url: result.secure_url,
        originalFileName: file.originalname,
        fileSizeBytes: file.size,
        storageProvider: 'cloudinary',
      };
    } catch (err) {
      console.warn('[Upload] Cloudinary upload failed, falling back to local storage:', err.message);
    }
  }

  // Local development fallback served from /uploads/<filename>
  return {
    url: `/uploads/${file.filename}`,
    originalFileName: file.originalname,
    fileSizeBytes: file.size,
    storageProvider: 'local',
  };
};

module.exports = { upload, persistUploadedFile, uploadDir };
