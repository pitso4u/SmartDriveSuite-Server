import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Calculator, 
  Package,
  BookOpen,
  GraduationCap,
  DollarSign,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';

export default function Pricing() {
  const [activeTab, setActiveTab] = useState('course');
  const [coursePricing, setCoursePricing] = useState([]);
  const [lessonPricing, setLessonPricing] = useState([]);
  const [specialCourses, setSpecialCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    license_code: 'Code 08',
    package_name: '',
    number_of_lessons: 0,
    price: 0,
    includes_test_hire: false,
    description: '',
    is_active: true
  });

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      setLoading(true);
      switch (activeTab) {
        case 'course':
          const courseResponse = await endpoints.coursePricing.getAll();
          setCoursePricing(Array.isArray(courseResponse.data) ? courseResponse.data : []);
          break;
        case 'lesson':
          const lessonResponse = await endpoints.lessonPricing.getAll();
          setLessonPricing(Array.isArray(lessonResponse.data) ? lessonResponse.data : []);
          break;
        case 'special':
          const specialResponse = await endpoints.specialCourses.getAll();
          setSpecialCourses(Array.isArray(specialResponse.data) ? specialResponse.data : []);
          break;
      }
    } catch (error) {
      toast.error(`Failed to fetch ${activeTab} pricing`);
      console.error(`Error fetching ${activeTab} pricing:`, error);
      switch (activeTab) {
        case 'course':
          setCoursePricing([]);
          break;
        case 'lesson':
          setLessonPricing([]);
          break;
        case 'special':
          setSpecialCourses([]);
          break;
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (activeTab === 'course') {
        if (editingItem) {
          await endpoints.coursePricing.update(editingItem.pricing_id, formData);
          toast.success('Course pricing updated successfully');
        } else {
          await endpoints.coursePricing.create(formData);
          toast.success('Course pricing created successfully');
        }
      } else if (activeTab === 'lesson') {
        if (editingItem) {
          await endpoints.lessonPricing.update(editingItem.pricing_id, formData);
          toast.success('Lesson pricing updated successfully');
        } else {
          await endpoints.lessonPricing.create(formData);
          toast.success('Lesson pricing created successfully');
        }
      } else if (activeTab === 'special') {
        if (editingItem) {
          await endpoints.specialCourses.update(editingItem.course_id, formData);
          toast.success('Special course updated successfully');
        } else {
          await endpoints.specialCourses.create(formData);
          toast.success('Special course created successfully');
        }
      }
      setShowForm(false);
      setEditingItem(null);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error('Failed to save pricing');
      console.error('Error saving pricing:', error);
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    if (activeTab === 'course') {
      setFormData({
        license_code: item.license_code,
        package_name: item.package_name,
        number_of_lessons: item.number_of_lessons,
        price: item.price,
        includes_test_hire: item.includes_test_hire,
        description: item.description || '',
        is_active: item.is_active
      });
    } else if (activeTab === 'lesson') {
      setFormData({
        license_code: item.license_code,
        min_lessons: item.min_lessons,
        max_lessons: item.max_lessons,
        price_per_lesson: item.price_per_lesson,
        total_price: item.total_price,
        is_active: item.is_active
      });
    } else if (activeTab === 'special') {
      setFormData({
        course_name: item.course_name,
        duration_days: item.duration_days,
        price: item.price,
        description: item.description || '',
        is_active: item.is_active
      });
    }
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this pricing item?')) {
      try {
        switch (activeTab) {
          case 'course':
            await endpoints.coursePricing.delete(id);
            break;
          case 'lesson':
            await endpoints.lessonPricing.delete(id);
            break;
          case 'special':
            await endpoints.specialCourses.delete(id);
            break;
        }
        toast.success('Pricing item deleted successfully');
        fetchData();
      } catch (error) {
        toast.error('Failed to delete pricing item');
        console.error('Error deleting pricing item:', error);
      }
    }
  };

  const resetForm = () => {
    if (activeTab === 'course') {
      setFormData({
        license_code: 'Code 08',
        package_name: '',
        number_of_lessons: 0,
        price: 0,
        includes_test_hire: false,
        description: '',
        is_active: true
      });
    } else if (activeTab === 'lesson') {
      setFormData({
        license_code: 'Code 08',
        min_lessons: 0,
        max_lessons: 0,
        price_per_lesson: 0,
        total_price: 0,
        is_active: true
      });
    } else if (activeTab === 'special') {
      setFormData({
        course_name: '',
        duration_days: 0,
        price: 0,
        description: '',
        is_active: true
      });
    }
  };

  const getStatusIcon = (isActive) => {
    return isActive ? 
      <CheckCircle className="h-4 w-4 text-green-500" /> : 
      <XCircle className="h-4 w-4 text-red-500" />;
  };

  const filteredData = () => {
    const data = activeTab === 'course' ? coursePricing : 
                 activeTab === 'lesson' ? lessonPricing : specialCourses;
    
    if (!Array.isArray(data)) return [];
    
    return data.filter(item => {
      if (activeTab === 'course') {
        return item.package_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
               item.license_code?.toLowerCase().includes(searchTerm.toLowerCase());
      } else if (activeTab === 'lesson') {
        return item.license_code?.toLowerCase().includes(searchTerm.toLowerCase());
      } else {
        return item.course_name?.toLowerCase().includes(searchTerm.toLowerCase());
      }
    });
  };

  const tabs = [
    { id: 'course', name: 'Course Pricing', icon: Package },
    { id: 'lesson', name: 'Lesson Pricing', icon: BookOpen },
    { id: 'special', name: 'Special Courses', icon: GraduationCap }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-text">Pricing Configuration</h1>
          <p className="text-textSecondary">Manage course and lesson pricing</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Pricing
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-border">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-textSecondary hover:text-text hover:border-gray-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.name}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-textSecondary h-4 w-4" />
        <input
          type="text"
          placeholder={`Search ${activeTab} pricing...`}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Course Pricing Tab */}
      {activeTab === 'course' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredData().map((course) => (
            <div key={course.pricing_id} className="bg-surface border border-border rounded-lg p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-text">{course.package_name}</h3>
                  <p className="text-sm text-textSecondary">{course.license_code}</p>
                </div>
                <div className="flex items-center gap-1">
                  {getStatusIcon(course.is_active)}
                  <span className="text-sm text-textSecondary">
                    {course.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Lessons:</span>
                  <span className="text-text">{course.number_of_lessons}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Price:</span>
                  <span className="text-text font-semibold">R{course.price}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Test Hire:</span>
                  <span className="text-text">
                    {course.includes_test_hire ? 'Included' : 'Not Included'}
                  </span>
                </div>
              </div>

              {course.description && (
                <div className="mb-4">
                  <p className="text-sm text-textSecondary">{course.description}</p>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(course)}
                  className="flex-1 flex items-center justify-center gap-1 bg-blue-500 text-white py-2 px-3 rounded hover:bg-blue-600 transition-colors text-sm"
                >
                  <Edit className="h-3 w-3" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(course.pricing_id)}
                  className="flex-1 flex items-center justify-center gap-1 bg-red-500 text-white py-2 px-3 rounded hover:bg-red-600 transition-colors text-sm"
                >
                  <Trash2 className="h-3 w-3" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lesson Pricing Tab */}
      {activeTab === 'lesson' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredData().map((lesson) => (
            <div key={lesson.pricing_id} className="bg-surface border border-border rounded-lg p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-text">{lesson.license_code}</h3>
                  <p className="text-sm text-textSecondary">
                    {lesson.min_lessons === lesson.max_lessons ? 
                      `${lesson.min_lessons} lessons` : 
                      `${lesson.min_lessons}-${lesson.max_lessons} lessons`
                    }
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {getStatusIcon(lesson.is_active)}
                  <span className="text-sm text-textSecondary">
                    {lesson.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Per Lesson:</span>
                  <span className="text-text">R{lesson.price_per_lesson}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Total:</span>
                  <span className="text-text font-semibold">R{lesson.total_price}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(lesson)}
                  className="flex-1 flex items-center justify-center gap-1 bg-blue-500 text-white py-2 px-3 rounded hover:bg-blue-600 transition-colors text-sm"
                >
                  <Edit className="h-3 w-3" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(lesson.pricing_id)}
                  className="flex-1 flex items-center justify-center gap-1 bg-red-500 text-white py-2 px-3 rounded hover:bg-red-600 transition-colors text-sm"
                >
                  <Trash2 className="h-3 w-3" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Special Courses Tab */}
      {activeTab === 'special' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredData().map((course) => (
            <div key={course.course_id} className="bg-surface border border-border rounded-lg p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-text">{course.course_name}</h3>
                  <p className="text-sm text-textSecondary">
                    {course.duration_days} days
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {getStatusIcon(course.is_active)}
                  <span className="text-sm text-textSecondary">
                    {course.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Duration:</span>
                  <span className="text-text">{course.duration_days} days</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Price:</span>
                  <span className="text-text font-semibold">R{course.price}</span>
                </div>
              </div>

              {course.description && (
                <div className="mb-4">
                  <p className="text-sm text-textSecondary">{course.description}</p>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(course)}
                  className="flex-1 flex items-center justify-center gap-1 bg-blue-500 text-white py-2 px-3 rounded hover:bg-blue-600 transition-colors text-sm"
                >
                  <Edit className="h-3 w-3" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(course.course_id)}
                  className="flex-1 flex items-center justify-center gap-1 bg-red-500 text-white py-2 px-3 rounded hover:bg-red-600 transition-colors text-sm"
                >
                  <Trash2 className="h-3 w-3" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-surface p-6 rounded-lg w-full max-w-md">
            <h2 className="text-xl font-bold text-text mb-4">
              {editingItem ? 'Edit Pricing' : 'Add New Pricing'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              {activeTab === 'course' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">
                      License Code *
                    </label>
                    <select
                      required
                      value={formData.license_code}
                      onChange={(e) => setFormData({ ...formData, license_code: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="Code 08">Code 08</option>
                      <option value="Code 10">Code 10</option>
                      <option value="Code 14">Code 14</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">
                      Package Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.package_name}
                      onChange={(e) => setFormData({ ...formData, package_name: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">Lessons *</label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={formData.number_of_lessons}
                        onChange={(e) => setFormData({ ...formData, number_of_lessons: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">Price *</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                        className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="includes_test_hire"
                      checked={formData.includes_test_hire}
                      onChange={(e) => setFormData({ ...formData, includes_test_hire: e.target.checked })}
                      className="rounded border-border"
                    />
                    <label htmlFor="includes_test_hire" className="text-sm font-medium text-text">
                      Includes test hire
                    </label>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </>
              )}

              {activeTab === 'lesson' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">
                      License Code *
                    </label>
                    <select
                      required
                      value={formData.license_code}
                      onChange={(e) => setFormData({ ...formData, license_code: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="Code 08">Code 08</option>
                      <option value="Code 10">Code 10</option>
                      <option value="Code 14">Code 14</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">Min Lessons *</label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={formData.min_lessons}
                        onChange={(e) => setFormData({ ...formData, min_lessons: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">Max Lessons</label>
                      <input
                        type="number"
                        min="1"
                        value={formData.max_lessons}
                        onChange={(e) => setFormData({ ...formData, max_lessons: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">Price Per Lesson *</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={formData.price_per_lesson}
                        onChange={(e) => setFormData({ ...formData, price_per_lesson: parseFloat(e.target.value) })}
                        className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">Total Price *</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={formData.total_price}
                        onChange={(e) => setFormData({ ...formData, total_price: parseFloat(e.target.value) })}
                        className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'special' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">
                      Course Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.course_name}
                      onChange={(e) => setFormData({ ...formData, course_name: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">Duration (Days)</label>
                      <input
                        type="number"
                        min="1"
                        value={formData.duration_days}
                        onChange={(e) => setFormData({ ...formData, duration_days: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">Price *</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                        className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text mb-1">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="rounded border-border"
                />
                <label htmlFor="is_active" className="text-sm font-medium text-text">
                  Active
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-primary text-white py-2 px-4 rounded-lg hover:bg-primary/90 transition-colors"
                >
                  {editingItem ? 'Update' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingItem(null);
                    resetForm();
                  }}
                  className="flex-1 bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {filteredData().length === 0 && (
        <div className="text-center py-12">
          <Calculator className="h-12 w-12 text-textSecondary mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text mb-2">No pricing found</h3>
          <p className="text-textSecondary">
            {searchTerm ? 'Try adjusting your search terms' : `No ${activeTab} pricing configured`}
          </p>
        </div>
      )}
    </div>
  );
}
