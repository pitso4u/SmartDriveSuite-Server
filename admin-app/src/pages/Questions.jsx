import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, FileText, Save, Upload, X } from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import { getServerURL } from '../utils/serverDiscovery';

const normalizeImagePath = (imageUrl) => {
  if (!imageUrl || typeof imageUrl !== 'string') return '';

  const trimmed = imageUrl.trim();
  if (!trimmed) return '';

  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const url = new URL(trimmed);
      const path = url.pathname.replace(/^\/+/, '');

      if (path.startsWith('api/uploads/')) {
        return path.replace(/^api\/uploads\//, '');
      }

      if (path.startsWith('uploads/')) {
        return path.replace(/^uploads\//, '');
      }

      return path;
    }
  } catch (error) {
    console.warn('Failed to parse image URL', error);
  }

  if (trimmed.startsWith('/api/uploads/')) {
    return trimmed.replace(/^\/?api\/uploads\//, '');
  }

  if (trimmed.startsWith('api/uploads/')) {
    return trimmed.replace(/^api\/uploads\//, '');
  }

  if (trimmed.startsWith('/uploads/')) {
    return trimmed.replace(/^\/?uploads\//, '');
  }

  return trimmed;
};

const resolveImageUrl = (imageUrl) => {
  const normalized = normalizeImagePath(imageUrl);
  if (!normalized) return '';

  if (normalized.startsWith('http://') || normalized.startsWith('https://')) {
    return normalized;
  }

  const serverBase = getServerURL();
  if (serverBase) {
    return `${serverBase}/api/uploads/${normalized}`;
  }

  return `/api/uploads/${normalized}`;
};

export default function Questions() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [formData, setFormData] = useState({
    category: 'controls',
    question_text: '',
    image_url: '',
    has_image: false,
    option1: '',
    option2: '',
    option3: '',
    correct_option: ''
  });
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      const response = await endpoints.questions.getAll();
      const rawData = response.data?.data || response.data || [];
      const normalized = Array.isArray(rawData)
        ? rawData.map(question => ({
            ...question,
            image_url: normalizeImagePath(question.image_url),
          }))
        : [];
      setQuestions(normalized);
    } catch (error) {
      toast.error('Failed to fetch questions');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (question) => {
    const id = question.question_id || question.id;
    const category = question.category;
    if (!id || !category) {
      toast.error('Cannot delete: missing question id or category');
      return;
    }
    if (window.confirm('Are you sure you want to delete this question?')) {
      try {
        await endpoints.questions.delete(id, category);
        toast.success('Question deleted successfully');
        fetchQuestions();
      } catch (error) {
        toast.error('Failed to delete question');
      }
    }
  };

  const handleAddNew = () => {
    setEditingQuestion(null);
    setFormData({
      category: 'controls',
      question_text: '',
      image_url: '',
      has_image: false,
      option1: '',
      option2: '',
      option3: '',
      correct_option: ''
    });
    setIsModalOpen(true);
  };

  const handleEdit = (question) => {
    setEditingQuestion(question);
    setFormData({
      category: question.category || 'controls',
      question_text: question.question_text || '',
      image_url: normalizeImagePath(question.image_url) || '',
      has_image: question.has_image || false,
      option1: question.option1 || '',
      option2: question.option2 || '',
      option3: question.option3 || '',
      correct_option: question.correct_option != null ? String(question.correct_option) : ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        image_url: normalizeImagePath(formData.image_url),
        has_image: formData.has_image === true || formData.has_image === 'true',
      };

      if (editingQuestion) {
        const questionId = editingQuestion.question_id || editingQuestion.id;
        const sourceCategory = editingQuestion.category;
        if (!questionId || !sourceCategory) {
          toast.error('Cannot update: missing question id or category');
          return;
        }
        await endpoints.questions.update(questionId, payload, sourceCategory);
        toast.success('Question updated successfully');
      } else {
        // Create new question
        await endpoints.questions.create(payload);
        toast.success('Question created successfully');
      }
      setIsModalOpen(false);
      fetchQuestions();
    } catch (error) {
      const message = error.response?.data?.message
        || (editingQuestion ? 'Failed to update question' : 'Failed to create question');
      toast.error(message);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    // Coerce has_image to boolean
    const nextValue = name === 'has_image' ? (value === true || value === 'true') : value;
    setFormData(prev => ({
      ...prev,
      [name]: nextValue
    }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    setUploadingImage(true);
    const formData = new FormData();
    formData.append('image', file);

    const serverURL = getServerURL();
    const uploadEndpoint = serverURL ? `${serverURL}/upload_image` : '/upload_image';

    try {
      const response = await fetch(uploadEndpoint, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Upload failed with status ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Unexpected response format from server');
      }

      const result = await response.json();

      if (result.success) {
        const imageUrl = result.imageUrl || result.image_url;
        const normalizedImageUrl = normalizeImagePath(imageUrl);
        setFormData(prev => ({
          ...prev,
          image_url: normalizedImageUrl,
          has_image: true
        }));
        toast.success('Image uploaded successfully');
      } else {
        toast.error(result.message || 'Failed to upload image');
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };

  const removeImage = () => {
    setFormData(prev => ({
      ...prev,
      image_url: '',
      has_image: false
    }));
  };

  const filteredQuestions = questions.filter(question => {
    const matchesSearch = question.question_text?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         question.category?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || question.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Questions</h1>
          <p className="text-gray-600">Manage training questions and assessments</p>
        </div>
        <button 
          onClick={handleAddNew}
          className="btn btn-primary flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Question
        </button>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col gap-4">
          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            <span className="text-sm font-medium text-gray-700 mr-2">Filter by category:</span>
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1 text-sm font-medium rounded-full transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-primary-100 text-primary-800'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All Categories
            </button>
            <button
              onClick={() => setSelectedCategory('controls')}
              className={`px-3 py-1 text-sm font-medium rounded-full transition-colors ${
                selectedCategory === 'controls'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Controls
            </button>
            <button
              onClick={() => setSelectedCategory('signs')}
              className={`px-3 py-1 text-sm font-medium rounded-full transition-colors ${
                selectedCategory === 'signs'
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Signs
            </button>
            <button
              onClick={() => setSelectedCategory('rules')}
              className={`px-3 py-1 text-sm font-medium rounded-full transition-colors ${
                selectedCategory === 'rules'
                  ? 'bg-red-100 text-red-800'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Rules
            </button>
          </div>
          
          {/* Search Bar */}
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Search questions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input pl-10"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Question Counts Summary */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Question Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">
              {questions.filter(q => q.category === 'controls').length}
            </div>
            <div className="text-sm text-blue-700">Controls Questions</div>
          </div>
          <div className="bg-yellow-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-yellow-600">
              {questions.filter(q => q.category === 'signs').length}
            </div>
            <div className="text-sm text-yellow-700">Signs Questions</div>
          </div>
          <div className="bg-red-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-red-600">
              {questions.filter(q => q.category === 'rules').length}
            </div>
            <div className="text-sm text-red-700">Rules Questions</div>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-gray-600">
              {questions.length}
            </div>
            <div className="text-sm text-gray-700">Total Questions</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Question
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Image
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Options
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Correct Answer
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredQuestions.map((question, index) => (
                <tr key={`${question.category}-${question.question_id || question.id || index}-${index}`} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button 
                        onClick={() => handleEdit(question)}
                        className="text-primary-600 hover:text-primary-900"
                        title="Edit question"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(question)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete question"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <FileText className="h-5 w-5 text-gray-400 mr-2" />
                      <div className="text-sm text-gray-900 max-w-md truncate">
                        {question.question_text}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                 {question.image_url ? (
                       <img
                         src={resolveImageUrl(question.image_url)}
                         alt="Question"
                         className="h-12 w-12 rounded object-cover border"
                         onError={(e) => { e.currentTarget.style.display = 'none'; }}
                       />
                     ) : (
                       <div className="h-12 w-12 rounded bg-gray-100 text-gray-400 flex items-center justify-center text-xs">
                         No image
                       </div>
                     )}
                   </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {question.category}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div className="text-sm text-gray-700">
                      {[question.option1, question.option2, question.option3]
                        .filter(Boolean)
                        .map((opt, i) => (
                          <div key={i}>{`${i + 1}. ${opt}`}</div>
                        ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div className="text-sm text-gray-900">
                      {`Option ${question.correct_option}`}
                      {question[`option${question.correct_option}`] && (
                        <div className="text-xs text-gray-500">"{question[`option${question.correct_option}`]}"</div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingQuestion ? 'Edit Question' : 'Add New Question'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category *
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                required
                className="input"
              >
                <option value="controls">Controls</option>
                <option value="rules">Rules</option>
                <option value="signs">Signs</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Has Image
              </label>
              <select
                name="has_image"
                value={formData.has_image}
                onChange={handleInputChange}
                className="input"
              >
                <option value={false}>No</option>
                <option value={true}>Yes</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Question Text *
              </label>
              <textarea
                name="question_text"
                value={formData.question_text}
                onChange={handleInputChange}
                required
                rows={3}
                className="input"
                placeholder="Enter the question text"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Option 1 *
              </label>
              <input
                type="text"
                name="option1"
                value={formData.option1}
                onChange={handleInputChange}
                required
                className="input"
                placeholder="Enter option 1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Option 2 *
              </label>
              <input
                type="text"
                name="option2"
                value={formData.option2}
                onChange={handleInputChange}
                required
                className="input"
                placeholder="Enter option 2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Option 3 *
              </label>
              <input
                type="text"
                name="option3"
                value={formData.option3}
                onChange={handleInputChange}
                required
                className="input"
                placeholder="Enter option 3"
              />
            </div>


            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Correct Option *
              </label>
              <select
                name="correct_option"
                value={formData.correct_option}
                onChange={handleInputChange}
                required
                className="input"
              >
                <option value="">Select correct option</option>
                <option value="1">Option 1</option>
                <option value="2">Option 2</option>
                <option value="3">Option 3</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Question Image
              </label>
              
             {/* Image Preview */}
               {formData.image_url && (
                 <div className="mb-4 relative">
                   <img
                     src={resolveImageUrl(formData.image_url)}
                     alt="Question preview"
                     className="h-32 w-auto rounded border object-contain"
                   />
                   <button
                     type="button"
                     onClick={removeImage}
                     className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                   >
                     <X className="h-4 w-4" />
                   </button>
                 </div>
               )}

              {/* Upload Section */}
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <label className="cursor-pointer bg-blue-50 hover:bg-blue-100 text-blue-700 px-4 py-2 rounded-md border border-blue-200 transition-colors">
                    <Upload className="h-4 w-4 inline mr-2" />
                    {uploadingImage ? 'Uploading...' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={uploadingImage}
                    />
                  </label>
                  
                  {formData.image_url && (
                    <span className="text-sm text-green-600">
                      ✓ Image uploaded
                    </span>
                  )}
                </div>

                {/* Manual URL Input (fallback) */}
                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    Or enter image URL manually:
                  </label>
                  <input
                    type="text"
                    name="image_url"
                    value={formData.image_url}
                    onChange={handleInputChange}
                    className="input text-sm"
                    placeholder="Enter image URL (optional)"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary flex items-center"
            >
              <Save className="h-4 w-4 mr-2" />
              {editingQuestion ? 'Update Question' : 'Create Question'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
