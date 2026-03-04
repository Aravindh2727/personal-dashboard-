const fs = require('fs-extra');
const path = require('path');
const File = require('../models/File');
const Media = require('../models/Media');
const Resume = require('../models/Resume');
const AppError = require('../utils/AppError');
const { formatFileSize } = require('../utils/helpers');

class FileService {
  /**
   * Delete file from filesystem
   * @param {string} filePath - Path to file
   * @returns {Promise<boolean>}
   */
  async deletePhysicalFile(filePath) {
    try {
      await fs.remove(filePath);
      return true;
    } catch (error) {
      console.error('Error deleting physical file:', error);
      return false;
    }
  }

  /**
   * Get file stats
   * @param {string} filePath - Path to file
   * @returns {Promise<Object>}
   */
  async getFileStats(filePath) {
    try {
      const stats = await fs.stat(filePath);
      return {
        exists: true,
        size: stats.size,
        formattedSize: formatFileSize(stats.size),
        created: stats.birthtime,
        modified: stats.mtime,
        isFile: stats.isFile(),
        isDirectory: stats.isDirectory()
      };
    } catch (error) {
      return {
        exists: false,
        error: error.message
      };
    }
  }

  /**
   * Create directory if it doesn't exist
   * @param {string} dirPath - Directory path
   * @returns {Promise<void>}
   */
  async ensureDirectory(dirPath) {
    await fs.ensureDir(dirPath);
  }

  /**
   * Move file to new location
   * @param {string} oldPath - Current path
   * @param {string} newPath - New path
   * @returns {Promise<boolean>}
   */
  async moveFile(oldPath, newPath) {
    try {
      await fs.move(oldPath, newPath, { overwrite: true });
      return true;
    } catch (error) {
      console.error('Error moving file:', error);
      throw new AppError('Failed to move file', 500);
    }
  }

  /**
   * Copy file to new location
   * @param {string} sourcePath - Source path
   * @param {string} destPath - Destination path
   * @returns {Promise<boolean>}
   */
  async copyFile(sourcePath, destPath) {
    try {
      await fs.copy(sourcePath, destPath);
      return true;
    } catch (error) {
      console.error('Error copying file:', error);
      throw new AppError('Failed to copy file', 500);
    }
  }

  /**
   * Get all files in a directory
   * @param {string} dirPath - Directory path
   * @returns {Promise<Array>}
   */
  async listFiles(dirPath) {
    try {
      const files = await fs.readdir(dirPath);
      const fileStats = await Promise.all(
        files.map(async (file) => {
          const filePath = path.join(dirPath, file);
          const stats = await this.getFileStats(filePath);
          return {
            name: file,
            path: filePath,
            ...stats
          };
        })
      );
      return fileStats;
    } catch (error) {
      console.error('Error listing files:', error);
      throw new AppError('Failed to list files', 500);
    }
  }

  /**
   * Clean up orphaned files (files in uploads without database records)
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Cleanup stats
   */
  async cleanupOrphanedFiles(userId) {
    const stats = {
      deleted: 0,
      errors: 0,
      skipped: 0
    };

    try {
      // Get all files from database for this user
      const dbFiles = await File.find({ userId }).lean();
      const dbMedia = await Media.find({ userId }).lean();
      const dbResume = await Resume.findOne({ userId }).lean();

      // Collect all valid file paths
      const validPaths = new Set([
        ...dbFiles.map(f => f.path),
        ...dbMedia.map(m => m.path),
        ...(dbResume ? [dbResume.path] : [])
      ].filter(Boolean));

      // Check upload directories
      const uploadDirs = [
        path.join('src/uploads/files', userId.toString()),
        path.join('src/uploads/media', userId.toString()),
        path.join('src/uploads/resumes', userId.toString())
      ];

      for (const dir of uploadDirs) {
        if (await fs.pathExists(dir)) {
          const files = await fs.readdir(dir);
          
          for (const file of files) {
            const filePath = path.join(dir, file);
            
            // Skip if file is in valid paths
            if (validPaths.has(filePath)) {
              stats.skipped++;
              continue;
            }

            // Delete orphaned file
            try {
              await fs.remove(filePath);
              stats.deleted++;
            } catch (error) {
              console.error(`Error deleting orphaned file ${filePath}:`, error);
              stats.errors++;
            }
          }
        }
      }

      return stats;
    } catch (error) {
      console.error('Error during cleanup:', error);
      throw new AppError('Failed to cleanup files', 500);
    }
  }

  /**
   * Get storage usage for user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Storage stats
   */
  async getStorageUsage(userId) {
    try {
      // Get all files
      const files = await File.find({ userId }).lean();
      const media = await Media.find({ userId }).lean();
      const resume = await Resume.findOne({ userId }).lean();

      // Calculate total size
      let totalSize = 0;
      const categories = {
        files: { count: 0, size: 0 },
        media: { count: 0, size: 0 },
        resume: { count: 0, size: 0 }
      };

      files.forEach(file => {
        categories.files.count++;
        categories.files.size += file.size;
        totalSize += file.size;
      });

      media.forEach(item => {
        categories.media.count++;
        categories.media.size += item.size;
        totalSize += item.size;
      });

      if (resume) {
        categories.resume.count = 1;
        categories.resume.size = resume.size;
        totalSize += resume.size;
      }

      return {
        totalSize,
        formattedTotal: formatFileSize(totalSize),
        categories: {
          files: {
            ...categories.files,
            formattedSize: formatFileSize(categories.files.size)
          },
          media: {
            ...categories.media,
            formattedSize: formatFileSize(categories.media.size)
          },
          resume: {
            ...categories.resume,
            formattedSize: formatFileSize(categories.resume.size)
          }
        }
      };
    } catch (error) {
      console.error('Error getting storage usage:', error);
      throw new AppError('Failed to get storage usage', 500);
    }
  }

  /**
   * Validate file before upload
   * @param {Object} file - File object from multer
   * @param {string} type - Upload type (files/resumes/media)
   * @returns {Object} Validation result
   */
  validateFile(file, type) {
    const maxSize = parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024;
    const allowedTypes = {
      files: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain',
        'application/zip',
        'application/x-zip-compressed',
        'application/json',
        'text/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      ],
      resumes: ['application/pdf'],
      media: [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif',
        'image/webp',
        'image/svg+xml',
        'video/mp4',
        'video/webm',
        'video/ogg',
        'video/quicktime'
      ]
    };

    const errors = [];

    // Check size
    if (file.size > maxSize) {
      errors.push(`File too large. Max size is ${formatFileSize(maxSize)}`);
    }

    // Check type
    if (allowedTypes[type] && !allowedTypes[type].includes(file.mimetype)) {
      errors.push(`Invalid file type. Allowed types: ${allowedTypes[type].join(', ')}`);
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Get file extension from mimetype
   * @param {string} mimetype - File mimetype
   * @returns {string} File extension
   */
  getExtensionFromMimeType(mimetype) {
    const mimeToExt = {
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/png': '.png',
      'image/gif': '.gif',
      'image/webp': '.webp',
      'image/svg+xml': '.svg',
      'video/mp4': '.mp4',
      'video/webm': '.webm',
      'video/ogg': '.ogv',
      'video/quicktime': '.mov',
      'application/pdf': '.pdf',
      'application/msword': '.doc',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
      'text/plain': '.txt',
      'application/zip': '.zip',
      'application/x-zip-compressed': '.zip',
      'application/json': '.json',
      'text/csv': '.csv',
      'application/vnd.ms-excel': '.xls',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx'
    };

    return mimeToExt[mimetype] || '.bin';
  }

  /**
   * Generate unique filename
   * @param {string} originalName - Original filename
   * @param {string} mimetype - File mimetype
   * @returns {string} Unique filename
   */
  generateUniqueFilename(originalName, mimetype) {
    const timestamp = Date.now();
    const random = Math.round(Math.random() * 1E9);
    const ext = this.getExtensionFromMimeType(mimetype) || path.extname(originalName);
    return `${timestamp}-${random}${ext}`;
  }

  /**
   * Sanitize filename (remove special characters)
   * @param {string} filename - Original filename
   * @returns {string} Sanitized filename
   */
  sanitizeFilename(filename) {
    return filename.replace(/[^a-zA-Z0-9.-]/g, '_');
  }

  /**
   * Get user's upload directory
   * @param {string} userId - User ID
   * @param {string} type - Upload type
   * @returns {string} Directory path
   */
  getUserUploadDir(userId, type) {
    return path.join('src/uploads', type, userId.toString());
  }

  /**
   * Ensure user's upload directory exists
   * @param {string} userId - User ID
   * @param {string} type - Upload type
   * @returns {Promise<string>} Directory path
   */
  async ensureUserUploadDir(userId, type) {
    const dir = this.getUserUploadDir(userId, type);
    await this.ensureDirectory(dir);
    return dir;
  }

  /**
   * Create thumbnail for image (placeholder - would need sharp or similar)
   * @param {string} imagePath - Path to original image
   * @param {string} userId - User ID
   * @returns {Promise<string|null>} Thumbnail path or null
   */
  async createImageThumbnail(imagePath, userId) {
    // This is a placeholder. In production, you'd use sharp or similar
    // For now, return the original path
    return imagePath;
  }

  /**
   * Extract video metadata (placeholder)
   * @param {string} videoPath - Path to video
   * @returns {Promise<Object>} Video metadata
   */
  async extractVideoMetadata(videoPath) {
    // This is a placeholder. In production, you'd use ffmpeg or similar
    return {
      duration: null,
      dimensions: null
    };
  }

  /**
   * Extract image dimensions (placeholder)
   * @param {string} imagePath - Path to image
   * @returns {Promise<Object>} Image dimensions
   */
  async extractImageDimensions(imagePath) {
    // This is a placeholder. In production, you'd use sharp or jimp
    return {
      width: null,
      height: null
    };
  }
}

module.exports = new FileService();