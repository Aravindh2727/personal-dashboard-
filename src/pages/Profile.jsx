// D:\new\personal-dashboard\src\pages\Profile.jsx
import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import Input from '../components/common/Input'
import Modal from '../components/common/Modal'
import { 
  Camera, 
  User, 
  Loader, 
  AlertCircle, 
  CheckCircle,
  Linkedin,
  Github,
  Globe,
  Link2,
  Plus,
  X,
  ExternalLink
} from 'lucide-react'

export default function Profile() {
  const { user, updateUser } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [socialLinks, setSocialLinks] = useState([])
  const [newLink, setNewLink] = useState({ platform: '', url: '' })
  const [showAddLink, setShowAddLink] = useState(false)
  const formRef = useRef(null)
  const isMounted = useRef(true)
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    bio: ''
  })
  
  const [avatar, setAvatar] = useState('')
  const [originalAvatar, setOriginalAvatar] = useState('')

  // Platform options
  const platformOptions = [
    { value: 'linkedin', label: 'LinkedIn', icon: Linkedin, color: 'text-blue-600' },
    { value: 'github', label: 'GitHub', icon: Github, color: 'text-gray-800 dark:text-gray-200' },
    { value: 'twitter', label: 'Twitter', icon: Globe, color: 'text-sky-500' },
    { value: 'portfolio', label: 'Portfolio', icon: Globe, color: 'text-purple-600' },
    { value: 'drive', label: 'Google Drive', icon: Globe, color: 'text-green-600' },
    { value: 'other', label: 'Other', icon: Link2, color: 'text-gray-600' }
  ]

  // Set up mounted flag
  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
    }
  }, [])

  // Update form data when user changes
  useEffect(() => {
    if (user && isMounted.current) {
      console.log('User data loaded:', user)
      console.log('Social links from user:', user.socialLinks)
      
      setFormData({
        name: user.name || '',
        email: user.email || '',
        bio: user.bio || ''
      })
      setAvatar(user.profilePhoto || '')
      setOriginalAvatar(user.profilePhoto || '')
      
      // Load social links from user object
      setSocialLinks(user.socialLinks || [])
    }
  }, [user])

  // Compress image before uploading
  const compressImage = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      
      reader.onload = (e) => {
        const img = new Image();
        img.src = e.target.result;
        
        img.onload = () => {
          // Create canvas for compression
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          
          // Max dimensions (keep aspect ratio)
          const maxWidth = 400;
          const maxHeight = 400;
          
          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          
          // Draw and compress
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          
          // Convert to compressed JPEG (0.8 quality)
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
          
          console.log(`Image compressed: ${Math.round(compressedDataUrl.length / 1024)}KB`);
          resolve(compressedDataUrl);
        };
        
        img.onerror = (error) => {
          reject(error);
        };
      };
      
      reader.onerror = (error) => {
        reject(error);
      };
    });
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Check file size (max 10MB before compression)
    if (file.size > 10 * 1024 * 1024) {
      setError('File too large! Please select an image under 10MB.');
      return;
    }
    
    // Check file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError('Please select a valid image file (JPEG, PNG, GIF, WEBP)');
      return;
    }
    
    try {
      setUploading(true);
      setError('');
      
      // Compress the image
      const compressedImage = await compressImage(file);
      if (isMounted.current) {
        setAvatar(compressedImage);
      }
      
    } catch (error) {
      console.error('Error processing image:', error);
      if (isMounted.current) {
        setError('Failed to process image. Please try another file.');
      }
    } finally {
      if (isMounted.current) {
        setUploading(false);
      }
    }
  };

  const handleAddLink = () => {
    if (newLink.platform && newLink.url) {
      let url = newLink.url;
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
      }
      
      setSocialLinks([...socialLinks, { ...newLink, url }]);
      setNewLink({ platform: '', url: '' });
      setShowAddLink(false);
    }
  };

  const handleRemoveLink = (index) => {
    const updatedLinks = socialLinks.filter((_, i) => i !== index);
    setSocialLinks(updatedLinks);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Prevent submission if form is not connected
    if (!formRef.current) {
      console.error('Form is not connected');
      return;
    }
    
    setError('');
    setSuccess('');
    
    try {
      setUploading(true);
      
      // Prepare update data - only send changed fields
      const updateData = {};
      
      // Only include fields that have changed
      if (formData.name !== user?.name) {
        updateData.name = formData.name;
      }
      
      if (formData.bio !== user?.bio) {
        updateData.bio = formData.bio || '';
      }
      
      if (avatar && avatar !== user?.profilePhoto) {
        updateData.profilePhoto = avatar;
      }
      
      // Only include social links if they've changed
      if (JSON.stringify(socialLinks) !== JSON.stringify(user?.socialLinks || [])) {
        updateData.socialLinks = socialLinks;
      }

      console.log('Submitting profile update:', updateData);
      
      // Only make API call if there are changes
      if (Object.keys(updateData).length > 0) {
        // Pass the updateData which only contains changed fields
        // The backend will merge this with existing user data
        await updateUser(updateData);
        
        if (isMounted.current) {
          setSuccess('Profile updated successfully!');
        }
      } else {
        if (isMounted.current) {
          setSuccess('No changes to save.');
        }
      }
      
      // Close modal after 1.5 seconds
      setTimeout(() => {
        if (isMounted.current) {
          setIsEditing(false);
          setSuccess('');
        }
      }, 1500);
      
    } catch (error) {
      console.error('Update failed:', error);
      if (isMounted.current) {
        setError(error.message || 'Failed to update profile. Please try again.');
      }
    } finally {
      if (isMounted.current) {
        setUploading(false);
      }
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setError('');
    setSuccess('');
    // Revert to original values
    setSocialLinks(user?.socialLinks || []);
    setAvatar(originalAvatar);
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
      bio: user?.bio || ''
    });
    setShowAddLink(false);
    setNewLink({ platform: '', url: '' });
  };

  const handleModalClose = () => {
    handleCancel();
  };

  const isValidImage = (dataUrl) => {
    return dataUrl && (dataUrl.startsWith('data:image/') || dataUrl.startsWith('http'));
  };

  const getPlatformIcon = (platform) => {
    const option = platformOptions.find(opt => opt.value === platform);
    return option?.icon || Link2;
  };

  const getPlatformColor = (platform) => {
    const option = platformOptions.find(opt => opt.value === platform);
    return option?.color || 'text-gray-600';
  };

  const formatUrl = (url) => {
    if (!url) return '#';
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return `https://${url}`;
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Profile</h1>

      <Card>
        <div className="flex flex-col md:flex-row items-start space-y-4 md:space-y-0 md:space-x-6">
          {/* Avatar */}
          <div className="relative mx-auto md:mx-0">
            <div className="h-24 w-24 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700 ring-4 ring-white dark:ring-gray-800 shadow-lg">
              {avatar && isValidImage(avatar) ? (
                <img 
                  src={avatar} 
                  alt={user?.name} 
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    console.error('Failed to load profile image');
                    e.target.onerror = null;
                    e.target.src = '';
                    setAvatar('');
                  }}
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
                  <User className="h-12 w-12 text-white" />
                </div>
              )}
              
              {/* Upload overlay */}
              {uploading && (
                <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-full">
                  <Loader className="h-6 w-6 text-white animate-spin" />
                </div>
              )}
            </div>
            
            <label
              htmlFor="avatar-upload"
              className={`absolute bottom-0 right-0 p-1.5 bg-blue-600 rounded-full cursor-pointer hover:bg-blue-700 transition-colors shadow-lg ${
                uploading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
              title="Change profile picture"
            >
              <Camera className="h-4 w-4 text-white" />
            </label>
            
            <input
              type="file"
              id="avatar-upload"
              accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
              className="hidden"
              onChange={handleAvatarChange}
              disabled={uploading}
            />
          </div>

          {/* Info */}
          <div className="flex-1 text-center md:text-left">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{user?.name}</h2>
            <p className="text-gray-500 dark:text-gray-400">{user?.email}</p>
            {user?.bio && (
              <p className="mt-2 text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                {user.bio}
              </p>
            )}
            
            {/* Social Links Display */}
            {user?.socialLinks && user.socialLinks.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2 justify-center md:justify-start">
                {user.socialLinks.map((link, index) => {
                  const Icon = getPlatformIcon(link.platform);
                  const color = getPlatformColor(link.platform);
                  return (
                    <a
                      key={index}
                      href={formatUrl(link.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors ${color}`}
                    >
                      <Icon className="h-4 w-4 mr-1" />
                      <span className="text-sm capitalize">{link.platform}</span>
                      <ExternalLink className="h-3 w-3 ml-1 opacity-60" />
                    </a>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                No social links added yet.
              </p>
            )}
            
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => setIsEditing(true)}
              disabled={uploading}
            >
              Edit Profile
            </Button>
          </div>
        </div>
      </Card>

      {/* Edit Modal */}
      <Modal 
        isOpen={isEditing} 
        onClose={handleModalClose} 
        title="Edit Profile" 
        size="lg"
      >
        <form 
          ref={formRef}
          onSubmit={handleSubmit} 
          className="space-y-4"
        >
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-sm flex items-start">
              <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          
          {success && (
            <div className="p-3 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-lg text-sm flex items-start">
              <CheckCircle className="h-5 w-5 mr-2 flex-shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}
          
          <Input
            label="Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            disabled={uploading}
          />
          
          <Input
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            disabled={true}
            className="bg-gray-50 dark:bg-gray-700 cursor-not-allowed"
          />
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Bio
            </label>
            <textarea
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              rows={4}
              disabled={uploading}
              placeholder="Tell us about yourself..."
              className="w-full px-3 py-2 border rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed resize-none"
            />
          </div>

          {/* Social Links Section */}
          <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Social Links</h3>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setShowAddLink(true)}
                disabled={uploading}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Link
              </Button>
            </div>

            {/* Add Link Form */}
            {showAddLink && (
              <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                  <select
                    value={newLink.platform}
                    onChange={(e) => setNewLink({ ...newLink, platform: e.target.value })}
                    className="px-3 py-2 border rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    disabled={uploading}
                  >
                    <option value="">Select Platform</option>
                    {platformOptions.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <Input
                    placeholder="URL (e.g., https://...)"
                    value={newLink.url}
                    onChange={(e) => setNewLink({ ...newLink, url: e.target.value })}
                    disabled={uploading}
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowAddLink(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleAddLink}
                    disabled={!newLink.platform || !newLink.url}
                  >
                    Add
                  </Button>
                </div>
              </div>
            )}

            {/* Links List */}
            {socialLinks.length > 0 ? (
              <div className="space-y-2">
                {socialLinks.map((link, index) => {
                  const Icon = getPlatformIcon(link.platform);
                  const color = getPlatformColor(link.platform);
                  return (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        <Icon className={`h-5 w-5 ${color}`} />
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white capitalize">
                            {link.platform}
                          </p>
                          <a
                            href={formatUrl(link.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            {link.url}
                          </a>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveLink(index)}
                        className="p-1 text-gray-400 hover:text-red-500"
                        disabled={uploading}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
                No social links added. Click "Add Link" to add your profiles.
              </p>
            )}
          </div>
          
          {/* Avatar Preview in Modal */}
          {avatar && isValidImage(avatar) && avatar !== originalAvatar && (
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex items-center space-x-3">
              <div className="h-12 w-12 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700 ring-2 ring-blue-500">
                <img 
                  src={avatar} 
                  alt="Preview" 
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-blue-600 dark:text-blue-400">New profile picture selected</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Click Save Changes to update</p>
              </div>
            </div>
          )}
          
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <Button 
              type="button"
              variant="secondary" 
              onClick={handleCancel}
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button 
              type="submit"
              disabled={uploading}
              className={uploading ? 'opacity-50 cursor-not-allowed' : ''}
            >
              {uploading ? (
                <span className="flex items-center">
                  <Loader className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </span>
              ) : (
                'Save Changes'
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}