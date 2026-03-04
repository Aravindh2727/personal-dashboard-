// D:\new\personal-dashboard\src\pages\Files.jsx
import { useState, useRef, useEffect } from 'react'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import ConfirmDialog from '../components/common/ConfirmDialog'
import Modal from '../components/common/Modal'
import { 
  Folder, 
  File, 
  Upload, 
  Search, 
  Trash2, 
  Download, 
  Eye, 
  Grid, 
  List, 
  FileText, 
  Image, 
  Video,
  AlertCircle,
  RefreshCw,
  Loader,
  FileSpreadsheet,
  FileCode,
  Archive,
  ExternalLink,
  Clock,
  ChevronLeft,
  ChevronRight,
  X,
  Globe
} from 'lucide-react'
import { format } from 'date-fns'
import fileService from '../services/fileService'
import { useAuth } from '../context/AuthContext'

export default function Files() {
  const { user } = useAuth()
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [currentFolder, setCurrentFolder] = useState('root')
  const [viewMode, setViewMode] = useState('grid')
  const [uploading, setUploading] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState(null)
  const [previewData, setPreviewData] = useState(null)
  const [folderCounts, setFolderCounts] = useState({
    root: 0,
    documents: 0,
    images: 0,
    videos: 0,
    others: 0
  })
  const [imageErrors, setImageErrors] = useState({})
  const [loadedThumbnails, setLoadedThumbnails] = useState({})
  const [uploadCooldown, setUploadCooldown] = useState(0)
  const [useOnlineViewer, setUseOnlineViewer] = useState(false)
  
  const fileInputRef = useRef(null)
  const abortControllerRef = useRef(null)

  const folders = [
    { id: 'root', name: 'All Files', icon: Folder, color: 'text-blue-500', bgColor: 'bg-blue-100' },
    { id: 'documents', name: 'Documents', icon: FileText, color: 'text-green-500', bgColor: 'bg-green-100' },
    { id: 'images', name: 'Images', icon: Image, color: 'text-purple-500', bgColor: 'bg-purple-100' },
    { id: 'videos', name: 'Videos', icon: Video, color: 'text-red-500', bgColor: 'bg-red-100' },
    { id: 'others', name: 'Others', icon: Folder, color: 'text-gray-500', bgColor: 'bg-gray-100' },
  ]

  // Load files from backend
  const loadFiles = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const folderParam = currentFolder !== 'root' ? currentFolder : null
      const response = await fileService.getFiles(folderParam, 1, 100)
      
      console.log('Files API Response:', response)
      
      if (response?.data?.files) {
        setFiles(response.data.files)
        
        // Update folder counts
        if (response.data.folderCounts) {
          const counts = {
            root: response.data.files.length,
            documents: 0,
            images: 0,
            videos: 0,
            others: 0
          }
          
          response.data.folderCounts.forEach(item => {
            if (item._id) {
              counts[item._id] = item.count
            }
          })
          
          setFolderCounts(counts)
        }
      } else {
        setFiles([])
      }
    } catch (err) {
      console.error('Error loading files:', err)
      setError(err.response?.data?.message || err.message || 'Failed to load files')
    } finally {
      setLoading(false)
    }
  }

  // Load files on component mount and when folder changes
  useEffect(() => {
    if (user) {
      loadFiles()
    }
    
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      // Clean up all blob URLs
      Object.values(loadedThumbnails).forEach(url => {
        if (url && url.startsWith('blob:')) {
          URL.revokeObjectURL(url)
        }
      })
    }
  }, [currentFolder, user])

  // Load preview data when file is selected
  useEffect(() => {
    let isMounted = true
    
    const loadPreview = async () => {
      if (!selectedFile || !isPreviewOpen || useOnlineViewer) return
      
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      
      abortControllerRef.current = new AbortController()
      
      try {
        setPreviewLoading(true)
        setPreviewError(null)
        setPreviewData(null)
        
        const token = localStorage.getItem('token')
        const viewUrl = fileService.getFileViewUrl(selectedFile._id)
        
        console.log('Loading preview from:', viewUrl)
        
        const response = await fetch(viewUrl, {
          headers: {
            'Authorization': `Bearer ${token}`
          },
          signal: abortControllerRef.current.signal
        })
        
        if (!response.ok) {
          throw new Error(`Failed to load file: ${response.status} ${response.statusText}`)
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
  }, [selectedFile, isPreviewOpen, useOnlineViewer])

  // Preload thumbnails for images
  useEffect(() => {
    const preloadThumbnails = async () => {
      const token = localStorage.getItem('token')
      
      for (const file of files) {
        if (fileService.isImageFile(file) && !loadedThumbnails[file._id]) {
          try {
            const viewUrl = fileService.getFileViewUrl(file._id)
            const response = await fetch(viewUrl, {
              headers: { 'Authorization': `Bearer ${token}` }
            })
            
            if (response.ok) {
              const blob = await response.blob()
              const blobUrl = URL.createObjectURL(blob)
              setLoadedThumbnails(prev => ({ ...prev, [file._id]: blobUrl }))
            }
          } catch (err) {
            console.error('Failed to preload thumbnail:', err)
          }
        }
      }
    }
    
    if (files.length > 0 && viewMode === 'grid') {
      preloadThumbnails()
    }
  }, [files, viewMode])

  // Cooldown timer for rate limiting
  useEffect(() => {
    if (uploadCooldown > 0) {
      const timer = setInterval(() => {
        setUploadCooldown(prev => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
      
      return () => clearInterval(timer)
    }
  }, [uploadCooldown])

  const handleFileUpload = async (e) => {
    const uploadedFiles = Array.from(e.target.files)
    if (uploadedFiles.length === 0) return
    
    if (uploadCooldown > 0) {
      setError(`Please wait ${uploadCooldown} seconds before uploading again`)
      return
    }
    
    const maxSize = 50 * 1024 * 1024 // 50MB
    const oversizedFiles = uploadedFiles.filter(f => f.size > maxSize)
    
    if (oversizedFiles.length > 0) {
      setError(`Files too large: ${oversizedFiles.map(f => f.name).join(', ')}. Max size is 50MB`)
      return
    }
    
    try {
      setUploading(true)
      setError(null)
      
      const targetFolder = currentFolder !== 'root' ? currentFolder : 'others'
      
      console.log('Uploading files:', uploadedFiles.length, 'to folder:', targetFolder)
      
      const response = await fileService.uploadMultipleFiles(uploadedFiles, targetFolder)
      console.log('Upload response:', response)
      
      if (response?.data?.files) {
        setFiles(prevFiles => [...response.data.files, ...prevFiles])
        
        const counts = { ...folderCounts }
        response.data.files.forEach(file => {
          counts[file.folder] = (counts[file.folder] || 0) + 1
          counts.root = (counts.root || 0) + 1
        })
        setFolderCounts(counts)
      }
      
      e.target.value = ''
      
    } catch (err) {
      console.error('Error uploading files:', err)
      
      if (err.message?.includes('Too many upload attempts') || err.response?.status === 429) {
        setError('Too many uploads. Please wait a few minutes before uploading more files.')
        setUploadCooldown(60)
      } else {
        setError(err.response?.data?.message || err.message || 'Failed to upload files')
      }
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedFile) return
    
    try {
      setLoading(true)
      setError(null)
      
      await fileService.deleteFile(selectedFile._id)
      
      // Clean up thumbnail
      if (loadedThumbnails[selectedFile._id]) {
        URL.revokeObjectURL(loadedThumbnails[selectedFile._id])
        setLoadedThumbnails(prev => {
          const newState = { ...prev }
          delete newState[selectedFile._id]
          return newState
        })
      }
      
      setFiles(prevFiles => prevFiles.filter(f => f._id !== selectedFile._id))
      
      const counts = { ...folderCounts }
      counts[selectedFile.folder] = Math.max(0, (counts[selectedFile.folder] || 0) - 1)
      counts.root = Math.max(0, (counts.root || 0) - 1)
      setFolderCounts(counts)
      
      setIsDeleteDialogOpen(false)
      setSelectedFile(null)
      
    } catch (err) {
      console.error('Error deleting file:', err)
      setError(err.response?.data?.message || err.message || 'Failed to delete file')
    } finally {
      setLoading(false)
    }
  }

  const handleView = (file, index) => {
    console.log('Viewing file:', file.originalName || file.fileName)
    setSelectedFile(file)
    setSelectedIndex(index)
    setUseOnlineViewer(false)
    setIsPreviewOpen(true)
  }

  const handleDownloadClick = async (file) => {
    console.log('Downloading file:', file.originalName || file.fileName)
    try {
      await fileService.downloadFile(file._id, file.originalName || file.fileName)
    } catch (err) {
      console.error('Error downloading file:', err)
      
      if (err.message?.includes('Too many requests') || err.response?.status === 429) {
        setError('Too many download requests. Please wait a moment.')
      } else {
        setError('Failed to download file')
      }
    }
  }

  const handleNext = () => {
    const filtered = filteredFiles
    const nextIndex = (selectedIndex + 1) % filtered.length
    setSelectedIndex(nextIndex)
    setSelectedFile(filtered[nextIndex])
    setPreviewData(null)
    setPreviewError(null)
    setUseOnlineViewer(false)
  }

  const handlePrevious = () => {
    const filtered = filteredFiles
    const prevIndex = (selectedIndex - 1 + filtered.length) % filtered.length
    setSelectedIndex(prevIndex)
    setSelectedFile(filtered[prevIndex])
    setPreviewData(null)
    setPreviewError(null)
    setUseOnlineViewer(false)
  }

  const openInNewTab = (file) => {
    fileService.openInNewTab(file._id, false)
  }

  const openWithGoogleDocs = (file) => {
    const fileUrl = fileService.getFileViewUrlWithToken(file._id)
    const googleDocsUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(fileUrl)}&embedded=true`
    window.open(googleDocsUrl, '_blank')
  }

  const openWithOfficeOnline = (file) => {
    const fileUrl = fileService.getFileViewUrlWithToken(file._id)
    const officeUrl = `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(fileUrl)}`
    window.open(officeUrl, '_blank')
  }

  const toggleOnlineViewer = () => {
    setUseOnlineViewer(!useOnlineViewer)
  }

  const handleImageError = (fileId) => {
    setImageErrors(prev => ({ ...prev, [fileId]: true }))
  }

  const handleRetryUpload = () => {
    setUploadCooldown(0)
    setError(null)
    fileInputRef.current?.click()
  }

  // Filter files based on search term and current folder
  const filteredFiles = files.filter(file => {
    const fileName = file.originalName || file.fileName || ''
    const matchesSearch = fileName.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesFolder = currentFolder === 'root' || file.folder === currentFolder
    return matchesSearch && matchesFolder
  })

  const getFileIcon = (file) => {
    if (fileService.isImageFile(file)) return Image
    if (fileService.isVideoFile(file)) return Video
    if (fileService.isPdfFile(file)) return FileText
    if (fileService.isDocumentFile(file)) {
      const ext = fileService.getFileExtension(file.originalName || file.fileName)
      if (ext === 'xlsx' || ext === 'xls') return FileSpreadsheet
      if (ext === 'docx' || ext === 'doc') return FileText
      if (ext === 'txt' || ext === 'md') return FileCode
      if (ext === 'zip' || ext === 'rar' || ext === '7z' || ext === 'tar' || ext === 'gz') return Archive
    }
    return File
  }

  const getFileColor = (file) => {
    if (fileService.isImageFile(file)) return 'from-purple-500 to-pink-500'
    if (fileService.isVideoFile(file)) return 'from-red-500 to-orange-500'
    if (fileService.isPdfFile(file)) return 'from-red-500 to-red-600'
    if (fileService.isDocumentFile(file)) {
      const ext = fileService.getFileExtension(file.originalName || file.fileName)
      if (ext === 'xlsx' || ext === 'xls') return 'from-green-500 to-emerald-500'
      if (ext === 'docx' || ext === 'doc') return 'from-blue-500 to-indigo-500'
      return 'from-gray-500 to-gray-600'
    }
    return 'from-gray-500 to-gray-600'
  }

  const formatFileSize = (bytes) => {
    return fileService.formatFileSize(bytes)
  }

  const getFilePreview = () => {
    if (previewLoading) {
      return (
        <div className="flex items-center justify-center py-12">
          <Loader className="h-12 w-12 animate-spin text-blue-500" />
        </div>
      )
    }

    if (previewError) {
      return (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mb-4" />
          <p className="text-red-600 dark:text-red-400 mb-2">{previewError}</p>
          <div className="flex gap-3 flex-wrap justify-center">
            <Button variant="secondary" onClick={() => {
              setPreviewError(null)
              setPreviewData(null)
              setIsPreviewOpen(false)
              setTimeout(() => setIsPreviewOpen(true), 100)
            }}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
            <Button variant="primary" onClick={() => handleDownloadClick(selectedFile)}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>
        </div>
      )
    }

    if (!selectedFile) {
      return (
        <div className="flex items-center justify-center py-12">
          <Loader className="h-12 w-12 animate-spin text-blue-500" />
        </div>
      )
    }

    const fileType = selectedFile.mimeType || selectedFile.type || ''
    const fileName = selectedFile.originalName || selectedFile.fileName || ''
    const fileExt = fileName.split('.').pop()?.toLowerCase() || ''

    // Use online viewer if selected
    if (useOnlineViewer && fileService.isDocumentFile(selectedFile)) {
      const fileUrl = fileService.getFileViewUrlWithToken(selectedFile._id)
      return (
        <div className="w-full h-[70vh] flex flex-col">
          <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-t-lg flex justify-between items-center">
            <p className="text-sm text-blue-600 dark:text-blue-400">
              Using online document viewer
            </p>
            <Button variant="secondary" size="sm" onClick={toggleOnlineViewer}>
              Switch to local preview
            </Button>
          </div>
          <div className="flex-1 bg-white dark:bg-gray-800 rounded-b-lg overflow-hidden">
            <iframe
              src={`https://docs.google.com/viewer?url=${encodeURIComponent(fileUrl)}&embedded=true`}
              title={fileName}
              className="w-full h-full"
              onError={() => {
                setPreviewError('Failed to load online viewer. Try downloading instead.')
                setUseOnlineViewer(false)
              }}
            />
          </div>
        </div>
      )
    }

    if (fileService.isImageFile(selectedFile)) {
      return (
        <img 
          src={previewData}
          alt={fileName}
          className="max-w-full max-h-[70vh] object-contain rounded-lg"
          onError={() => setPreviewError('Failed to load image')}
        />
      )
    } else if (fileService.isVideoFile(selectedFile)) {
      return (
        <video 
          src={previewData}
          controls
          className="max-w-full max-h-[70vh] rounded-lg"
          onError={() => setPreviewError('Failed to load video')}
        >
          <source src={previewData} type={fileType} />
          Your browser does not support the video tag.
        </video>
      )
    } else if (fileService.isPdfFile(selectedFile)) {
      return (
        <iframe
          src={previewData}
          title={fileName}
          className="w-full h-[70vh] rounded-lg"
          onError={() => setPreviewError('Failed to load PDF')}
        />
      )
    } else if (fileService.isDocumentFile(selectedFile)) {
      const Icon = getFileIcon(selectedFile)
      const gradient = getFileColor(selectedFile)
      
      return (
        <div className="flex flex-col items-center justify-center py-8 text-center max-w-2xl mx-auto">
          <div className={`w-32 h-32 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center mb-6 shadow-lg`}>
            <Icon className="h-16 w-16 text-white" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            {fileName}
          </h3>
          <p className="text-gray-600 dark:text-gray-300 mb-2">
            {fileService.getFileTypeDescription(selectedFile)}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            Size: {formatFileSize(selectedFile.size)}
          </p>
          
          {/* Online Preview Options - Only appear here, no duplicate buttons */}
          <div className="w-full max-w-md">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 text-center">
              Online Preview Options
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Button 
                variant="secondary"
                onClick={() => openWithGoogleDocs(selectedFile)}
                className="w-full"
              >
                <Globe className="h-4 w-4 mr-2" />
                Google Docs
              </Button>
              <Button 
                variant="secondary"
                onClick={() => openWithOfficeOnline(selectedFile)}
                className="w-full"
              >
                <Globe className="h-4 w-4 mr-2" />
                Office Online
              </Button>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-3 text-center">
              Online viewers open in a new tab. Your file is private and authenticated.
            </p>
          </div>
        </div>
      )
    } else {
      const Icon = getFileIcon(selectedFile)
      const gradient = getFileColor(selectedFile)
      
      return (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className={`w-32 h-32 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center mb-6 shadow-lg`}>
            <Icon className="h-16 w-16 text-white" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            {fileName}
          </h3>
          <p className="text-gray-600 dark:text-gray-300 mb-4">
            {fileService.getFileTypeDescription(selectedFile)}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            Size: {formatFileSize(selectedFile.size)}
          </p>
          {/* No buttons here - they'll be in the footer only */}
        </div>
      )
    }
  }

  if (loading && files.length === 0) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <Loader className="h-12 w-12 animate-spin text-blue-500" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Files</h1>
        <div className="flex items-center space-x-2">
          <button
            onClick={loadFiles}
            className="p-2 text-gray-500 hover:text-blue-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className="h-5 w-5" />
          </button>

          <div className="flex border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 transition-colors ${
                viewMode === 'grid'
                  ? 'bg-blue-500 text-white'
                  : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
              title="Grid view"
            >
              <Grid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 transition-colors ${
                viewMode === 'list'
                  ? 'bg-blue-500 text-white'
                  : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
              title="List view"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
          
          <div className="relative">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              multiple
              className="hidden"
              disabled={uploading || uploadCooldown > 0}
            />
            <Button 
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || uploadCooldown > 0}
            >
              {uploading ? (
                <>
                  <Loader className="h-4 w-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : uploadCooldown > 0 ? (
                <>
                  <Clock className="h-4 w-4 mr-2" />
                  Wait {uploadCooldown}s
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Files
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-start">
            <AlertCircle className="h-5 w-5 text-red-500 mr-2 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-red-600 dark:text-red-400">{error}</p>
              {error.includes('Too many uploads') && (
                <button
                  onClick={handleRetryUpload}
                  className="mt-2 text-sm text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Try again after cooldown
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search files..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 pr-4 py-2 w-full border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Folders Sidebar */}
        <div className="space-y-2">
          <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Folders</h2>
          {folders.map(folder => (
            <button
              key={folder.id}
              onClick={() => setCurrentFolder(folder.id)}
              className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                currentFolder === folder.id
                  ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200'
                  : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              <folder.icon className={`h-5 w-5 ${currentFolder === folder.id ? '' : folder.color}`} />
              <span className="text-sm font-medium">{folder.name}</span>
              <span className="ml-auto text-xs text-gray-500">
                {folderCounts[folder.id] || 0}
              </span>
            </button>
          ))}
        </div>

        {/* Files Grid/List */}
        <div className="md:col-span-3">
          {filteredFiles.length > 0 ? (
            viewMode === 'grid' ? (
              // Grid View - Gallery Style
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredFiles.map((file, index) => {
                  const Icon = getFileIcon(file)
                  const gradient = getFileColor(file)
                  const hasImageError = imageErrors[file._id]
                  const thumbnailUrl = loadedThumbnails[file._id]
                  
                  return (
                    <div
                      key={file._id}
                      className="group relative aspect-square rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800 cursor-pointer transform transition-transform hover:scale-105 hover:shadow-xl"
                      onClick={() => handleView(file, index)}
                    >
                      {fileService.isImageFile(file) && !hasImageError && thumbnailUrl ? (
                        <img
                          src={thumbnailUrl}
                          alt={file.originalName || file.fileName}
                          className="w-full h-full object-cover"
                          onError={() => handleImageError(file._id)}
                          loading="lazy"
                        />
                      ) : fileService.isVideoFile(file) ? (
                        <div className="relative w-full h-full">
                          <div className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
                            <Icon className="h-12 w-12 text-white" />
                          </div>
                          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
                            <div className="w-12 h-12 rounded-full bg-white bg-opacity-90 flex items-center justify-center">
                              <Video className="h-6 w-6 text-gray-900" />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
                          <Icon className="h-12 w-12 text-white" />
                        </div>
                      )}
                      
                      {/* Hover overlay with actions */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="absolute bottom-0 left-0 right-0 p-3 text-white">
                          <p className="text-sm font-medium truncate">{file.originalName || file.fileName}</p>
                          <p className="text-xs opacity-75">{formatFileSize(file.size)}</p>
                        </div>
                        <div className="absolute top-2 right-2 flex space-x-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDownloadClick(file)
                            }}
                            className="p-1.5 bg-white rounded-lg text-gray-700 hover:bg-green-500 hover:text-white transition-colors"
                            title="Download"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedFile(file)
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
                        {file.folder}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              // List View - Gallery Style
              <div className="space-y-3">
                {filteredFiles.map((file, index) => {
                  const Icon = getFileIcon(file)
                  const gradient = getFileColor(file)
                  const hasImageError = imageErrors[file._id]
                  const thumbnailUrl = loadedThumbnails[file._id]
                  
                  return (
                    <div
                      key={file._id}
                      className="group bg-white dark:bg-gray-800 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-all cursor-pointer"
                      onClick={() => handleView(file, index)}
                    >
                      <div className="flex items-center p-3">
                        {/* Thumbnail */}
                        <div className="h-16 w-16 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700 flex-shrink-0">
                          {fileService.isImageFile(file) && !hasImageError && thumbnailUrl ? (
                            <img 
                              src={thumbnailUrl} 
                              alt={file.originalName || file.fileName} 
                              className="h-full w-full object-cover"
                              onError={() => handleImageError(file._id)}
                            />
                          ) : (
                            <div className={`h-full w-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
                              <Icon className="h-8 w-8 text-white" />
                            </div>
                          )}
                        </div>
                        
                        {/* File info */}
                        <div className="flex-1 ml-4">
                          <h3 className="text-sm font-medium text-gray-900 dark:text-white">
                            {file.originalName || file.fileName}
                          </h3>
                          <div className="flex items-center space-x-3 text-xs text-gray-500 dark:text-gray-400 mt-1">
                            <span className="flex items-center">
                              <Icon className="h-3 w-3 mr-1" />
                              {fileService.getFileTypeDescription(file)}
                            </span>
                            <span>•</span>
                            <span>{formatFileSize(file.size)}</span>
                            <span>•</span>
                            <span>{format(new Date(file.uploadedAt || file.createdAt), 'MMM d, yyyy')}</span>
                            <span>•</span>
                            <span className="capitalize">{file.folder}</span>
                          </div>
                        </div>
                        
                        {/* Action buttons */}
                        <div className="flex items-center space-x-2 ml-4 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDownloadClick(file)
                            }}
                            className="p-2 text-gray-500 hover:text-green-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            title="Download"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedFile(file)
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
                  <File className="h-12 w-12 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No files found
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-sm">
                  {searchTerm ? 'Try a different search term' : 'Upload files to get started. Supported files: Images, Videos, PDFs, Documents, and more.'}
                </p>
                {!searchTerm && (
                  <Button 
                    variant="primary"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadCooldown > 0}
                  >
                    {uploadCooldown > 0 ? (
                      <>
                        <Clock className="h-4 w-4 mr-2" />
                        Wait {uploadCooldown}s
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Files
                      </>
                    )}
                  </Button>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Preview Modal with Navigation */}
      <Modal 
        isOpen={isPreviewOpen} 
        onClose={() => {
          setIsPreviewOpen(false)
          setSelectedFile(null)
          setPreviewError(null)
          setPreviewData(null)
          setUseOnlineViewer(false)
        }} 
        title={selectedFile?.originalName || selectedFile?.fileName || 'File Preview'}
        size="full"
      >
        {selectedFile && (
          <div className="h-full flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                  {selectedFile.originalName || selectedFile.fileName}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {selectedIndex + 1} of {filteredFiles.length} • {formatFileSize(selectedFile.size)} • {selectedFile.folder}
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handlePrevious}
                  className="p-2 text-gray-500 hover:text-blue-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  disabled={filteredFiles.length <= 1}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  onClick={handleNext}
                  className="p-2 text-gray-500 hover:text-blue-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  disabled={filteredFiles.length <= 1}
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
                {getFilePreview()}
              </div>
            </div>
            
            {/* Modal Footer - SINGLE set of action buttons (NO DUPLICATES) */}
            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex justify-end space-x-3">
                {fileService.isDocumentFile(selectedFile) && !useOnlineViewer && (
                  <Button
                    variant="secondary"
                    onClick={toggleOnlineViewer}
                  >
                    <Globe className="h-4 w-4 mr-2" />
                    Try Online Viewer
                  </Button>
                )}
                <Button
                  variant="secondary"
                  onClick={() => openInNewTab(selectedFile)}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open in Browser
                </Button>
                <Button
                  variant="primary"
                  onClick={() => handleDownloadClick(selectedFile)}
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
          setSelectedFile(null)
        }}
        onConfirm={handleDelete}
        title="Delete File"
        message={`Are you sure you want to delete "${selectedFile?.originalName || selectedFile?.fileName}"? This action cannot be undone.`}
      />
    </div>
  )
}