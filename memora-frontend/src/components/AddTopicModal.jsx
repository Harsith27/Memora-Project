import { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Tag, Target, Plus, X, AlertCircle, Upload, Link, FileText, Calendar } from 'lucide-react';
import Modal from './Modal';

const AddTopicModal = ({ isOpen, onClose, onSubmit, loading = false }) => {
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    difficulty: 3,
    tags: [], // Will store attachment URLs
    externalLinks: [], // Will store external links like YouTube
    learnedDate: new Date().toISOString().split('T')[0] // Today's date in YYYY-MM-DD format
  });

  const [tagInput, setTagInput] = useState('');
  const [newLink, setNewLink] = useState({ title: '', url: '', type: 'youtube' });
  const [errors, setErrors] = useState({});



  const difficultyLabels = {
    1: 'Very Easy',
    2: 'Easy', 
    3: 'Medium',
    4: 'Hard',
    5: 'Very Hard'
  };

  const difficultyColors = {
    1: 'text-green-400 bg-green-400/10 border-green-400/20',
    2: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
    3: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20',
    4: 'text-orange-400 bg-orange-400/10 border-orange-400/20',
    5: 'text-red-400 bg-red-400/10 border-red-400/20'
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    } else if (formData.title.length > 200) {
      newErrors.title = 'Title must be less than 200 characters';
    }
    
    if (!formData.content.trim()) {
      newErrors.content = 'Content is required';
    } else if (formData.content.length > 10000) {
      newErrors.content = 'Content must be less than 10,000 characters';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      console.log('Submitting topic data:', formData);
      console.log('Current localStorage token:', localStorage.getItem('accessToken'));

      // Test API connectivity first
      try {
        const healthResponse = await fetch('http://localhost:3001/api/health');
        console.log('Health check response:', healthResponse.status);
      } catch (healthError) {
        console.error('Health check failed:', healthError);
        setErrors({ submit: 'Cannot connect to server. Please check if the backend is running.' });
        return;
      }

      await onSubmit(formData);
      console.log('Topic created successfully');
      handleClose();
    } catch (error) {
      console.error('Error creating topic:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      setErrors({ submit: error.message || 'Failed to create topic. Please try again.' });
    }
  };

  const handleClose = () => {
    setFormData({
      title: '',
      content: '',
      difficulty: 3,
      tags: [],
      externalLinks: [],
      learnedDate: new Date().toISOString().split('T')[0]
    });
    setTagInput('');
    setNewLink({ title: '', url: '', type: 'youtube' });
    setErrors({});
    onClose();
  };

  const addTag = () => {
    const url = tagInput.trim();
    if (url && !formData.tags.includes(url) && formData.tags.length < 5) {
      // Basic URL validation
      try {
        new URL(url);
        setFormData(prev => ({
          ...prev,
          tags: [...prev.tags, url]
        }));
        setTagInput('');
      } catch (error) {
        // If not a valid URL, still allow it (could be a file path)
        setFormData(prev => ({
          ...prev,
          tags: [...prev.tags, url]
        }));
        setTagInput('');
      }
    }
  };

  const removeTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleTagKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag();
    }
  };

  const addExternalLink = () => {
    if (newLink.title.trim() && newLink.url.trim()) {
      setFormData(prev => ({
        ...prev,
        externalLinks: [...prev.externalLinks, { ...newLink, addedAt: new Date() }]
      }));
      setNewLink({ title: '', url: '', type: 'youtube' });
    }
  };

  const removeExternalLink = (index) => {
    setFormData(prev => ({
      ...prev,
      externalLinks: prev.externalLinks.filter((_, i) => i !== index)
    }));
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add New Topic" size="lg">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Title */}
        <div>
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-300 mb-2">
            <BookOpen className="w-4 h-4" />
            <span>Title</span>
          </label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            placeholder="e.g., JavaScript Promises & Async/Await"
            className="w-full px-4 py-3 bg-black border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {errors.title && (
            <p className="mt-1 text-sm text-red-400 flex items-center space-x-1">
              <AlertCircle className="w-4 h-4" />
              <span>{errors.title}</span>
            </p>
          )}
        </div>

        {/* Content */}
        <div>
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-300 mb-2">
            <BookOpen className="w-4 h-4" />
            <span>Content</span>
          </label>
          <textarea
            value={formData.content}
            onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
            placeholder="Enter the main content you want to learn and remember..."
            rows={4}
            className="w-full px-4 py-3 bg-black border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
          <div className="flex justify-between mt-1">
            {errors.content && (
              <p className="text-sm text-red-400 flex items-center space-x-1">
                <AlertCircle className="w-4 h-4" />
                <span>{errors.content}</span>
              </p>
            )}
            <p className="text-sm text-gray-400 ml-auto">
              {formData.content.length}/10,000
            </p>
          </div>
        </div>

        {/* Difficulty */}
        <div>
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-300 mb-2">
            <Target className="w-4 h-4" />
            <span>Difficulty</span>
          </label>
          <div className="space-y-2">
            <div className="flex space-x-2">
              {[1, 2, 3, 4, 5].map(level => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, difficulty: level }))}
                  className={`flex-1 py-2 px-3 rounded-lg border text-sm font-medium transition-all ${
                    formData.difficulty === level
                      ? difficultyColors[level]
                      : 'text-gray-400 bg-black border-white/10 hover:border-white/20'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
            <p className="text-sm text-gray-400 text-center">
              {difficultyLabels[formData.difficulty]}
            </p>
          </div>
        </div>

        {/* Learned Date */}
        <div>
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-300 mb-2">
            <Calendar className="w-4 h-4" />
            <span>Date Learned</span>
          </label>
          <input
            type="date"
            value={formData.learnedDate}
            onChange={(e) => setFormData(prev => ({ ...prev, learnedDate: e.target.value }))}
            className="w-full px-3 py-2 bg-black border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors"
            max={new Date().toISOString().split('T')[0]} // Can't select future dates
          />
          <p className="text-xs text-gray-400 mt-1">
            When did you first learn this topic? (Default: Today)
          </p>
        </div>

        {/* Attachments/Links */}
        <div>
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-300 mb-2">
            <Tag className="w-4 h-4" />
            <span>Attachments & Links</span>
            <span className="text-gray-500 text-xs">(optional)</span>
          </label>

          {/* File Upload and Link Input */}
          <div className="space-y-3 mb-3">
            {/* File Upload */}
            <div className="flex items-center space-x-2">
              <input
                type="file"
                id="file-upload"
                multiple
                accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg"
                onChange={(e) => {
                  const files = Array.from(e.target.files);
                  files.forEach(file => {
                    if (formData.tags.length < 5) {
                      const fileUrl = URL.createObjectURL(file);
                      setFormData(prev => ({
                        ...prev,
                        tags: [...prev.tags, `${file.name} (${file.type})`]
                      }));
                    }
                  });
                  e.target.value = ''; // Reset input
                }}
                className="hidden"
              />
              <label
                htmlFor="file-upload"
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-black border border-white/20 rounded-lg text-gray-300 hover:bg-white/5 cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Files</span>
              </label>
            </div>

            {/* URL Input */}
            <div className="flex space-x-2">
              <input
                type="url"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={handleTagKeyPress}
                placeholder="Or paste YouTube link, PDF URL, etc..."
                className="flex-1 px-4 py-2 bg-black border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                type="button"
                onClick={addTag}
                disabled={!tagInput.trim() || formData.tags.length >= 5}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:text-gray-400 text-white rounded-lg transition-colors flex items-center space-x-1"
              >
                <Link className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Attachment List */}
          {formData.tags.length > 0 && (
            <div className="space-y-2">
              {formData.tags.map((link, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-black border border-white/20 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-blue-600/20 rounded-lg flex items-center justify-center">
                      <Tag className="w-4 h-4 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-sm text-white truncate max-w-xs">{link}</p>
                      <p className="text-xs text-gray-400">
                        {link.includes('youtube.com') || link.includes('youtu.be') ? 'YouTube Video' :
                         link.includes('.pdf') ? 'PDF Document' :
                         link.includes('.doc') ? 'Document' : 'Link'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeTag(link)}
                    className="p-1 text-gray-400 hover:text-red-400 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {formData.tags.length >= 5 && (
            <p className="text-sm text-yellow-400 mt-1">Maximum 5 attachments allowed</p>
          )}
        </div>

        {/* External Links (YouTube, etc.) */}
        <div>
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-300 mb-2">
            <Link className="w-4 h-4" />
            <span>External Links</span>
            <span className="text-gray-500 text-xs">(YouTube, Google Drive, etc.)</span>
          </label>

          {/* Add new link */}
          <div className="bg-black border border-white/20 rounded-lg p-4 mb-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
              <input
                type="text"
                placeholder="Link title (e.g., 'React Tutorial')"
                value={newLink.title}
                onChange={(e) => setNewLink(prev => ({ ...prev, title: e.target.value }))}
                className="bg-black border border-white/20 rounded px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
              />
              <select
                value={newLink.type}
                onChange={(e) => setNewLink(prev => ({ ...prev, type: e.target.value }))}
                className="bg-black border border-white/20 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              >
                <option value="youtube">YouTube</option>
                <option value="google_drive">Google Drive</option>
                <option value="notion">Notion</option>
                <option value="github">GitHub</option>
                <option value="website">Website</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="flex space-x-2">
              <input
                type="url"
                placeholder="https://..."
                value={newLink.url}
                onChange={(e) => setNewLink(prev => ({ ...prev, url: e.target.value }))}
                className="flex-1 bg-black border border-white/20 rounded px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={addExternalLink}
                disabled={!newLink.title.trim() || !newLink.url.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* External links list */}
          {formData.externalLinks.length > 0 && (
            <div className="space-y-2">
              {formData.externalLinks.map((link, index) => (
                <div key={index} className="flex items-center justify-between bg-black border border-white/20 rounded-lg p-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-blue-600/20 rounded-lg flex items-center justify-center">
                      <Link className="w-4 h-4 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-sm text-white">{link.title}</p>
                      <p className="text-xs text-gray-400 capitalize">{link.type.replace('_', ' ')}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeExternalLink(index)}
                    className="p-1 text-gray-400 hover:text-red-400 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Submit Error */}
        {errors.submit && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
            <p className="text-red-400 text-sm flex items-center space-x-2">
              <AlertCircle className="w-4 h-4" />
              <span>{errors.submit}</span>
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex space-x-3 pt-4">
          <button
            type="button"
            onClick={handleClose}
            className="flex-1 px-4 py-3 text-gray-400 hover:text-white hover:bg-white/5 border border-white/10 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white rounded-lg transition-colors flex items-center justify-center space-x-2"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Creating...</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Create Topic</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default AddTopicModal;
