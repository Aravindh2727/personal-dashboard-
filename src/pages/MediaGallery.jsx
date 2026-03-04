// D:\new\personal-dashboard\src\pages\MediaGallery.jsx
import { useState, useRef, useEffect } from 'react'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import ConfirmDialog from '../components/common/ConfirmDialog'
import { 
  Upload, 
  Image, 
  Video, 
  Trash2, 
  X, 
  Grid, 
  Layout, 
  Loader, 
  AlertCircle, 
  RefreshCw,
  Download,
  Eye,
  File,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'
import { format } from 'date-fns'
import mediaService from '../services/mediaService'
import fileService from '../services/fileService'
import LoadingSpinner from '../components/common/LoadingSpinner'
import ErrorMessage from '../components/common/ErrorMessage'

export default function MediaGallery() {
  const [media, setMedia] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [view, setView] = useState('grid')
  const [selectedMedia, setSelectedMedia] = useState(null)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [imageErrors, setImageErrors] = useState({})
  const [previewData, setPreviewData] = useState(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState(null)
  const [loadedImages, setLoadedImages] = useState({})
  const abortControllerRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    loadMedia()
    
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      // Clean up all blob URLs
      Object.values(loadedImages).forEach(url => {
        if (url && url.startsWith('blob:')) {
          URL.revokeObjectURL(url)
        }
      })
    }
  }, [])

  // Load preview data when media is selected
  useEffect(() => {
    let isMounted = true
    
    const loadPreview = async () => {
      if (!selectedMedia || !isPreviewOpen) return
      
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      
      abortControllerRef.current = new AbortController()
      
      try {
        setPreviewLoading(true)
        setPreviewError(null)
        setPreviewData(null)
        
        const token = localStorage.getItem('token')
        const viewUrl = mediaService.getMediaViewUrl(selectedMedia._id)
        
        console.log('Loading media preview from:', viewUrl)
        
        const response = await fetch(viewUrl, {
          headers: {
            'Authorization': `Bearer ${token}`
          },
          signal: abortControllerRef.current.signal
        })
        
        if (!response.ok) {
          throw new Error(`Failed to load media: ${response.status} ${response.statusText}`)
        }
        
        const blob = await response.blob()
        
        if (isMounted) {
          const blobUrl = URL.createObjectURL(blob)
          setPreviewData(blobUrl)
        }
        
      } catch (err) {
        if (err.name === 'AbortError') {
          return
        }
        console.error('Error loading preview:', err)
        if (isMounted) {
          setPreviewError(err.message)
        }
      } finally {
        if (isMounted) {
          setPreviewLoading(false)
        }
      }
    }
    
    const timeoutId = setTimeout(loadPreview, 300)
    
    return () => {
      isMounted = false
      clearTimeout(timeoutId)
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      if (previewData) {
        URL.revokeObjectURL(previewData)
      }
    }
  }, [selectedMedia, isPreviewOpen])

  // Preload thumbnails for grid view
  useEffect(() => {
    const preloadThumbnails = async () => {
      const token = localStorage.getItem('token')
      
      for (const item of media) {
        if (item.type === 'image' && !loadedImages[item._id]) {
          try {
            const viewUrl = mediaService.getMediaViewUrl(item._id)
            const response = await fetch(viewUrl, {
              headers: { 'Authorization': `Bearer ${token}` }
            })
            
            if (response.ok) {
              const blob = await response.blob()
              const blobUrl = URL.createObjectURL(blob)
              setLoadedImages(prev => ({ ...prev, [item._id]: blobUrl }))
            }
          } catch (err) {
            console.error('Failed to preload thumbnail:', err)
          }
        }
      }
    }
    
    if (media.length > 0 && view === 'grid') {
      preloadThumbnails()
    }
  }, [media, view])

  const loadMedia = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await mediaService.getMedia()
      
      console.log('Media loaded:', response)
      
      const mediaFiles = (response.data?.media || []).filter(item => 
        item.type === 'image' || item.type === 'video'
      )
      
      setMedia(mediaFiles)
      setImageErrors({})
    } catch (err) {
      console.error('Error loading media:', err)
      setError(err.message || 'Failed to load media')
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return
    
    const mediaFiles = files.filter(file => 
      file.type.startsWith('image/') || file.type.startsWith('video/')
    )
    
    if (mediaFiles.length === 0) {
      setError('Please upload only image or video files')
      return
    }

    if (mediaFiles.length !== files.length) {
      setError('Some files were skipped. Only images and videos are allowed.')
    }
    
    try {
      setUploading(true)
      setError(null)
      await mediaService.uploadMultipleMedia(mediaFiles)
      await loadMedia()
    } catch (err) {
      console.error('Error uploading media:', err)
      setError(err.message || 'Failed to upload media')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleDelete = async () => {
    if (!selectedMedia) return
    
    try {
      setLoading(true)
      await mediaService.deleteMedia(selectedMedia._id)
      
      // Clean up blob URL
      if (loadedImages[selectedMedia._id]) {
        URL.revokeObjectURL(loadedImages[selectedMedia._id])
        setLoadedImages(prev => {
          const newState = { ...prev }
          delete newState[selectedMedia._id]
          return newState
        })
      }
      
      await loadMedia()
      setIsDeleteDialogOpen(false)
      setSelectedMedia(null)
      setIsPreviewOpen(false)
    } catch (err) {
      console.error('Error deleting media:', err)
      setError(err.message || 'Failed to delete media')
    } finally {
      setLoading(false)
    }
  }

  const handleImageError = (mediaId) => {
    setImageErrors(prev => ({ ...prev, [mediaId]: true }))
  }

  const handleDownload = async (media) => {
    try {
      const token = localStorage.getItem('token')
      const viewUrl = mediaService.getMediaViewUrl(media._id)
      const downloadUrl = `${viewUrl}?download=true`
      
      const response = await fetch(downloadUrl, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      
      if (!response.ok) {
        throw new Error('Download failed')
      }
      
      const blob = await response.blob()
      const blobUrl = window.URL.createObjectURL(blob)
      
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = media.originalName || 'media'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      window.URL.revokeObjectURL(blobUrl)
    } catch (err) {
      console.error('Error downloading media:', err)
      setError('Failed to download file')
    }
  }

  const handleRetryPreview = () => {
    setPreviewError(null)
    setPreviewData(null)
    setIsPreviewOpen(false)
    setTimeout(() => setIsPreviewOpen(true), 100)
  }

  const handleOpenGallery = (item, index) => {
    setSelectedMedia(item)
    setSelectedIndex(index)
    setIsPreviewOpen(true)
  }

  const handleNext = () => {
    const nextIndex = (selectedIndex + 1) % media.length
    setSelectedIndex(nextIndex)
    setSelectedMedia(media[nextIndex])
    setPreviewData(null)
    setPreviewError(null)
  }

  const handlePrevious = () => {
    const prevIndex = (selectedIndex - 1 + media.length) % media.length
    setSelectedIndex(prevIndex)
    setSelectedMedia(media[prevIndex])
    setPreviewData(null)
    setPreviewError(null)
  }

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getMediaUrl = (mediaItem) => {
    if (!mediaItem) return ''
    return mediaService.getMediaViewUrl(mediaItem._id)
  }

  if (loading && media.length === 0) {
    return <LoadingSpinner fullPage />
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Media Gallery</h1>
        <div className="flex space-x-2">
          <button
            onClick={loadMedia}
            className="p-2 text-gray-500 hover:text-blue-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className="h-5 w-5" />
          </button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setView(view === 'grid' ? 'list' : 'grid')}
          >
            {view === 'grid' ? <Layout className="h-4 w-4" /> : <Grid className="h-4 w-4" />}
          </Button>
          <div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              multiple
              accept="image/*,video/*"
              className="hidden"
              disabled={uploading}
            />
            <Button 
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? (
                <>
                  <Loader className="h-4 w-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Media
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-center text-red-600 dark:text-red-400">
            <AlertCircle className="h-5 w-5 mr-2" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {media.length > 0 ? (
        view === 'grid' ? (
          // Grid View - Gallery Style
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {media.map((item, index) => {
              const hasError = imageErrors[item._id]
              const thumbnailUrl = loadedImages[item._id] || getMediaUrl(item)
              
              return (
                <div
                  key={item._id}
                  className="group relative aspect-square rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800 cursor-pointer transform transition-transform hover:scale-105 hover:shadow-xl"
                  onClick={() => handleOpenGallery(item, index)}
                >
                  {item.type === 'image' && !hasError ? (
                    <img
                      src={thumbnailUrl}
                      alt={item.originalName}
                      className="w-full h-full object-cover"
                      onError={() => handleImageError(item._id)}
                      loading="lazy"
                    />
                  ) : item.type === 'video' ? (
                    <div className="relative w-full h-full">
                      <video 
                        src={thumbnailUrl}
                        className="w-full h-full object-cover"
                        onError={() => handleImageError(item._id)}
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
                        <div className="w-12 h-12 rounded-full bg-white bg-opacity-90 flex items-center justify-center">
                          <Video className="h-6 w-6 text-gray-900" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800">
                      <Image className="h-12 w-12 text-gray-400" />
                    </div>
                  )}
                  
                  {/* Hover overlay with actions */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="absolute bottom-0 left-0 right-0 p-3 text-white">
                      <p className="text-sm font-medium truncate">{item.originalName}</p>
                      <p className="text-xs opacity-75">{formatFileSize(item.size)}</p>
                    </div>
                    <div className="absolute top-2 right-2 flex space-x-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDownload(item)
                        }}
                        className="p-1.5 bg-white rounded-lg text-gray-700 hover:bg-blue-500 hover:text-white transition-colors"
                        title="Download"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedMedia(item)
                          setIsDeleteDialogOpen(true)
                        }}
                        className="p-1.5 bg-white rounded-lg text-gray-700 hover:bg-red-500 hover:text-white transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  
                  {/* File type badge */}
                  <div className="absolute top-2 left-2 px-2 py-1 bg-black bg-opacity-50 rounded-full text-xs text-white capitalize backdrop-blur-sm">
                    {item.type}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          // List View - Gallery Style List
          <div className="space-y-3">
            {media.map((item, index) => {
              const hasError = imageErrors[item._id]
              const thumbnailUrl = loadedImages[item._id] || getMediaUrl(item)
              
              return (
                <div
                  key={item._id}
                  className="group bg-white dark:bg-gray-800 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-all cursor-pointer"
                  onClick={() => handleOpenGallery(item, index)}
                >
                  <div className="flex items-center p-3">
                    {/* Thumbnail */}
                    <div className="h-16 w-16 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700 flex-shrink-0">
                      {item.type === 'image' && !hasError ? (
                        <img 
                          src={thumbnailUrl} 
                          alt={item.originalName} 
                          className="h-full w-full object-cover"
                          onError={() => handleImageError(item._id)}
                        />
                      ) : item.type === 'video' ? (
                        <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800">
                          <Video className="h-8 w-8 text-gray-500" />
                        </div>
                      ) : (
                        <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800">
                          <Image className="h-8 w-8 text-gray-500" />
                        </div>
                      )}
                    </div>
                    
                    {/* File info */}
                    <div className="flex-1 ml-4">
                      <h3 className="text-sm font-medium text-gray-900 dark:text-white">
                        {item.originalName}
                      </h3>
                      <div className="flex items-center space-x-3 text-xs text-gray-500 dark:text-gray-400 mt-1">
                        <span className="flex items-center">
                          {item.type === 'image' ? <Image className="h-3 w-3 mr-1" /> : <Video className="h-3 w-3 mr-1" />}
                          {item.type === 'image' ? 'Image' : 'Video'}
                        </span>
                        <span>•</span>
                        <span>{formatFileSize(item.size)}</span>
                        <span>•</span>
                        <span>{format(new Date(item.createdAt), 'MMM d, yyyy')}</span>
                        {item.caption && (
                          <>
                            <span>•</span>
                            <span className="truncate max-w-xs text-gray-600 dark:text-gray-300">
                              "{item.caption}"
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    
                    {/* Action buttons */}
                    <div className="flex items-center space-x-2 ml-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDownload(item)
                        }}
                        className="p-2 text-gray-500 hover:text-green-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                        title="Download"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedMedia(item)
                          setIsDeleteDialogOpen(true)
                        }}
                        className="p-2 text-gray-500 hover:text-red-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )
      ) : (
        <Card className="text-center py-16">
          <div className="flex flex-col items-center">
            <div className="w-24 h-24 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4">
              <Image className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No media files
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-sm">
              Upload images and videos to see them here. Supported formats: JPEG, PNG, GIF, WEBP, MP4, WebM, and more.
            </p>
            <Button onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-4 w-4 mr-2" />
              Upload Media
            </Button>
          </div>
        </Card>
      )}

      {/* Gallery Preview Modal with Navigation */}
      <Modal 
        isOpen={isPreviewOpen} 
        onClose={() => {
          setIsPreviewOpen(false)
          setSelectedMedia(null)
          setPreviewError(null)
          setPreviewData(null)
        }} 
        title={selectedMedia?.originalName || 'Media Preview'}
        size="full"
      >
        {selectedMedia && (
          <div className="h-full flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                  {selectedMedia.originalName}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {selectedIndex + 1} of {media.length} • {formatFileSize(selectedMedia.size)}
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handlePrevious}
                  className="p-2 text-gray-500 hover:text-blue-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  disabled={media.length <= 1}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  onClick={handleNext}
                  className="p-2 text-gray-500 hover:text-blue-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  disabled={media.length <= 1}
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <button
                  onClick={() => {
                    setIsPreviewOpen(false)
                    setIsDeleteDialogOpen(true)
                  }}
                  className="p-2 text-gray-500 hover:text-red-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  title="Delete"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
                <button
                  onClick={() => setIsPreviewOpen(false)}
                  className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            
            {/* Modal Content */}
            <div className="flex-1 p-4 overflow-auto bg-gray-50 dark:bg-gray-900">
              <div className="min-h-[500px] flex items-center justify-center">
                {previewLoading ? (
                  <div className="flex flex-col items-center">
                    <Loader className="h-12 w-12 animate-spin text-blue-500 mb-4" />
                    <p className="text-gray-500 dark:text-gray-400">Loading preview...</p>
                  </div>
                ) : previewError ? (
                  <div className="flex flex-col items-center text-center max-w-md">
                    <AlertCircle className="h-16 w-16 text-red-500 mb-4" />
                    <p className="text-red-600 dark:text-red-400 mb-2">{previewError}</p>
                    <div className="flex gap-3 mt-4">
                      <Button variant="secondary" onClick={handleRetryPreview}>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Retry
                      </Button>
                      <Button variant="primary" onClick={() => handleDownload(selectedMedia)}>
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  </div>
                ) : previewData ? (
                  selectedMedia.type === 'image' ? (
                    <img
                      src={previewData}
                      alt={selectedMedia.originalName}
                      className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-lg"
                      onError={() => setPreviewError('Failed to load image')}
                    />
                  ) : (
                    <video
                      src={previewData}
                      controls
                      className="max-w-full max-h-[70vh] rounded-lg shadow-lg"
                      onError={() => setPreviewError('Failed to load video')}
                    >
                      <source src={previewData} type={selectedMedia.mimeType} />
                      Your browser does not support the video tag.
                    </video>
                  )
                ) : (
                  <div className="flex items-center justify-center">
                    <Loader className="h-12 w-12 animate-spin text-blue-500" />
                  </div>
                )}
              </div>
            </div>
            
            {/* Modal Footer */}
            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center">
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {selectedMedia.caption && (
                    <p className="italic">"{selectedMedia.caption}"</p>
                  )}
                </div>
                <Button
                  variant="primary"
                  onClick={() => handleDownload(selectedMedia)}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => {
          setIsDeleteDialogOpen(false)
          setSelectedMedia(null)
        }}
        onConfirm={handleDelete}
        title="Delete Media"
        message={`Are you sure you want to delete "${selectedMedia?.originalName}"? This action cannot be undone.`}
      />
    </div>
  )
}