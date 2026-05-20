import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, addDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { Bell, Plus, Search, Edit, Trash2, Eye, Calendar, Users, Filter, Download, AlertCircle, Megaphone } from 'lucide-react';

const AnnouncementsManagement = () => {
  const [announcements, setAnnouncements] = useState([]);
  const [filteredAnnouncements, setFilteredAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    type: 'general',
    priority: 'medium',
    targetAudience: 'all',
    startDate: '',
    endDate: '',
    status: 'active'
  });

  const announcementTypes = [
    { value: 'general', label: 'General', color: 'bg-blue-100 text-blue-800' },
    { value: 'holiday', label: 'Holiday', color: 'bg-green-100 text-green-800' },
    { value: 'exam', label: 'Exam', color: 'bg-red-100 text-red-800' },
    { value: 'event', label: 'Event', color: 'bg-purple-100 text-purple-800' },
    { value: 'urgent', label: 'Urgent', color: 'bg-orange-100 text-orange-800' },
    { value: 'maintenance', label: 'Maintenance', color: 'bg-gray-100 text-gray-800' }
  ];

  const priorities = [
    { value: 'low', label: 'Low', color: 'bg-gray-100 text-gray-800' },
    { value: 'medium', label: 'Medium', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'high', label: 'High', color: 'bg-orange-100 text-orange-800' },
    { value: 'critical', label: 'Critical', color: 'bg-red-100 text-red-800' }
  ];

  const targetAudiences = [
    { value: 'all', label: 'All Users' },
    { value: 'students', label: 'Students Only' },
    { value: 'teachers', label: 'Teachers Only' },
    { value: 'admin', label: 'Admin Only' }
  ];

  const statusOptions = [
    { value: 'active', label: 'Active', color: 'bg-green-100 text-green-800' },
    { value: 'scheduled', label: 'Scheduled', color: 'bg-blue-100 text-blue-800' },
    { value: 'expired', label: 'Expired', color: 'bg-gray-100 text-gray-800' },
    { value: 'draft', label: 'Draft', color: 'bg-yellow-100 text-yellow-800' }
  ];

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  useEffect(() => {
    filterAnnouncements();
  }, [searchTerm, filterType, filterStatus, announcements]);

  const fetchAnnouncements = async () => {
    try {
      const announcementSnap = await getDocs(collection(db, 'announcements'));
      const announcementsData = announcementSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setAnnouncements(announcementsData);
      setFilteredAnnouncements(announcementsData);
    } catch (error) {
      console.error('Error fetching announcements:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterAnnouncements = () => {
    let filtered = announcements;

    if (searchTerm) {
      filtered = filtered.filter(announcement => 
        announcement.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        announcement.content?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterType) {
      filtered = filtered.filter(announcement => announcement.type === filterType);
    }

    if (filterStatus) {
      filtered = filtered.filter(announcement => announcement.status === filterStatus);
    }

    setFilteredAnnouncements(filtered);
  };

  const handleAddAnnouncement = async (e) => {
    e.preventDefault();
    try {
      const newAnnouncement = {
        title: formData.title,
        content: formData.content,
        type: formData.type,
        priority: formData.priority,
        targetAudience: formData.targetAudience,
        startDate: formData.startDate,
        endDate: formData.endDate,
        status: formData.status,
        createdBy: 'admin',
        createdAt: new Date(),
        views: 0
      };
      
      await addDoc(collection(db, 'announcements'), newAnnouncement);
      setShowAddModal(false);
      resetForm();
      fetchAnnouncements();
    } catch (error) {
      console.error('Error adding announcement:', error);
    }
  };

  const handleUpdateAnnouncement = async (e) => {
    e.preventDefault();
    try {
      const announcementRef = doc(db, 'announcements', selectedAnnouncement.id);
      const updateData = {
        title: formData.title,
        content: formData.content,
        type: formData.type,
        priority: formData.priority,
        targetAudience: formData.targetAudience,
        startDate: formData.startDate,
        endDate: formData.endDate,
        status: formData.status,
        updatedAt: new Date()
      };
      await updateDoc(announcementRef, updateData);
      setShowEditModal(false);
      resetForm();
      fetchAnnouncements();
    } catch (error) {
      console.error('Error updating announcement:', error);
    }
  };

  const handleDeleteAnnouncement = async (announcementId) => {
    if (window.confirm('Are you sure you want to delete this announcement?')) {
      try {
        await deleteDoc(doc(db, 'announcements', announcementId));
        fetchAnnouncements();
      } catch (error) {
        console.error('Error deleting announcement:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
      type: 'general',
      priority: 'medium',
      targetAudience: 'all',
      startDate: '',
      endDate: '',
      status: 'active'
    });
    setSelectedAnnouncement(null);
  };

  const openEditModal = (announcement) => {
    setSelectedAnnouncement(announcement);
    setFormData({
      title: announcement.title || '',
      content: announcement.content || '',
      type: announcement.type || 'general',
      priority: announcement.priority || 'medium',
      targetAudience: announcement.targetAudience || 'all',
      startDate: announcement.startDate || '',
      endDate: announcement.endDate || '',
      status: announcement.status || 'active'
    });
    setShowEditModal(true);
  };

  const openViewModal = (announcement) => {
    setSelectedAnnouncement(announcement);
    setShowViewModal(true);
  };

  const getTypeColor = (type) => {
    const typeObj = announcementTypes.find(t => t.value === type);
    return typeObj?.color || 'bg-gray-100 text-gray-800';
  };

  const getPriorityColor = (priority) => {
    const priorityObj = priorities.find(p => p.value === priority);
    return priorityObj?.color || 'bg-gray-100 text-gray-800';
  };

  const getStatusColor = (status) => {
    const statusObj = statusOptions.find(s => s.value === status);
    return statusObj?.color || 'bg-gray-100 text-gray-800';
  };

  const isAnnouncementActive = (announcement) => {
    const now = new Date();
    const startDate = announcement.startDate ? new Date(announcement.startDate) : null;
    const endDate = announcement.endDate ? new Date(announcement.endDate) : null;
    
    if (announcement.status !== 'active') return false;
    if (startDate && now < startDate) return false;
    if (endDate && now > endDate) return false;
    return true;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-16 h-16 border-4 border-islamic-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 px-2 sm:px-4 pb-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-islamic-600 to-islamic-700 text-white rounded-2xl p-4 sm:p-6 shadow-lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold mb-1 sm:mb-2">Announcements Management</h1>
            <p className="text-sm sm:text-base text-islamic-100">Create and manage announcements for the madrassa community</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="w-full sm:w-auto justify-center bg-white text-islamic-600 px-4 py-2 rounded-lg font-semibold hover:bg-islamic-50 transition-colors flex items-center gap-2"
          >
            <Plus size={20} />
            New Announcement
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Total Announcements" value={announcements.length} color="blue" />
        <StatCard title="Active" value={announcements.filter(a => isAnnouncementActive(a)).length} color="green" />
        <StatCard title="Scheduled" value={announcements.filter(a => a.status === 'scheduled').length} color="orange" />
        <StatCard title="High Priority" value={announcements.filter(a => a.priority === 'high' || a.priority === 'critical').length} color="red" />
      </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-xl shadow-md p-4 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search announcements..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent text-sm sm:text-base"
            />
          </div>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2.5 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent text-sm sm:text-base"
          >
            <option value="">All Types</option>
            {announcementTypes.map(type => (
              <option key={type.value} value={type.value}>{type.label}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2.5 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent text-sm sm:text-base"
          >
            <option value="">All Status</option>
            {statusOptions.map(status => (
              <option key={status.value} value={status.value}>{status.label}</option>
            ))}
          </select>
          <button className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2 text-sm sm:text-base">
            <Download size={18} />
            <span className="hidden md:inline">Export</span>
          </button>
        </div>
      </div>

      {/* Announcements List */}
      <div className="space-y-4">
        {filteredAnnouncements.map((announcement) => (
          <AnnouncementCard 
            key={announcement.id}
            announcement={announcement}
            onEdit={() => openEditModal(announcement)}
            onView={() => openViewModal(announcement)}
            onDelete={() => handleDeleteAnnouncement(announcement.id)}
            getTypeColor={getTypeColor}
            getPriorityColor={getPriorityColor}
            getStatusColor={getStatusColor}
            isActive={isAnnouncementActive(announcement)}
            announcementTypes={announcementTypes}
            targetAudiences={targetAudiences}
          />
        ))}
        {filteredAnnouncements.length === 0 && (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <Megaphone className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No announcements found</h3>
            <p className="mt-1 text-sm text-gray-500">Try adjusting your search or create a new announcement</p>
          </div>
        )}
      </div>

      {/* Add Announcement Modal */}
      {showAddModal && (
        <Modal title="Create New Announcement" onClose={() => setShowAddModal(false)}>
          <AnnouncementForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleAddAnnouncement}
            onCancel={() => setShowAddModal(false)}
            announcementTypes={announcementTypes}
            priorities={priorities}
            targetAudiences={targetAudiences}
            statusOptions={statusOptions}
            isEdit={false}
          />
        </Modal>
      )}

      {/* Edit Announcement Modal */}
      {showEditModal && (
        <Modal title="Edit Announcement" onClose={() => setShowEditModal(false)}>
          <AnnouncementForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleUpdateAnnouncement}
            onCancel={() => setShowEditModal(false)}
            announcementTypes={announcementTypes}
            priorities={priorities}
            targetAudiences={targetAudiences}
            statusOptions={statusOptions}
            isEdit={true}
          />
        </Modal>
      )}

      {/* View Announcement Modal */}
      {showViewModal && selectedAnnouncement && (
        <Modal title="Announcement Details" onClose={() => setShowViewModal(false)}>
          <AnnouncementDetails 
            announcement={selectedAnnouncement}
            getTypeColor={getTypeColor}
            getPriorityColor={getPriorityColor}
            getStatusColor={getStatusColor}
          />
        </Modal>
      )}
    </div>
  );
};

const AnnouncementCard = ({ announcement, onEdit, onView, onDelete, getTypeColor, getPriorityColor, getStatusColor, isActive, announcementTypes, targetAudiences }) => (
  <div className={`bg-white rounded-xl shadow-md p-6 border-l-4 ${
    isActive ? 'border-l-green-500' : 'border-l-gray-300'
  }`}>
    <div className="flex items-start justify-between">
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-2">
          <h3 className="text-lg font-semibold text-gray-900">{announcement.title}</h3>
          <span className={`px-2 py-1 text-xs rounded-full ${getTypeColor(announcement.type)}`}>
            {announcementTypes.find(t => t.value === announcement.type)?.label || announcement.type}
          </span>
          <span className={`px-2 py-1 text-xs rounded-full ${getPriorityColor(announcement.priority)}`}>
            {announcement.priority}
          </span>
          {!isActive && (
            <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(announcement.status)}`}>
              {announcement.status}
            </span>
          )}
        </div>
        <p className="text-gray-600 mb-3 line-clamp-2">{announcement.content}</p>
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span className="flex items-center gap-1">
            <Users size={14} />
            {targetAudiences.find(a => a.value === announcement.targetAudience)?.label || 'All Users'}
          </span>
          {announcement.startDate && (
            <span className="flex items-center gap-1">
              <Calendar size={14} />
              {announcement.startDate}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Eye size={14} />
            {announcement.views || 0} views
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2 ml-4">
        <button
          onClick={onView}
          className="p-2 text-islamic-600 hover:text-islamic-900 hover:bg-islamic-50 rounded"
          title="View"
        >
          <Eye size={16} />
        </button>
        <button
          onClick={onEdit}
          className="p-2 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded"
          title="Edit"
        >
          <Edit size={16} />
        </button>
        <button
          onClick={onDelete}
          className="p-2 text-red-600 hover:text-red-900 hover:bg-red-50 rounded"
          title="Delete"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  </div>
);

const StatCard = ({ title, value, color }) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    orange: 'bg-orange-500',
    red: 'bg-red-500'
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-md">
      <div className="flex items-center">
        <div className={`${colorClasses[color]} p-3 rounded-lg`}>
          <Bell className="text-white" size={24} />
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  );
};

const Modal = ({ title, children, onClose }) => (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
    <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            ×
          </button>
        </div>
      </div>
      <div className="p-6">
        {children}
      </div>
    </div>
  </div>
);

const AnnouncementForm = ({ formData, setFormData, onSubmit, onCancel, announcementTypes, priorities, targetAudiences, statusOptions, isEdit }) => (
  <form onSubmit={onSubmit} className="space-y-4">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="md:col-span-2">
        <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
        <input
          type="text"
          required
          value={formData.title}
          onChange={(e) => setFormData({...formData, title: e.target.value})}
          placeholder="Enter announcement title"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div className="md:col-span-2">
        <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
        <textarea
          required
          value={formData.content}
          onChange={(e) => setFormData({...formData, content: e.target.value})}
          placeholder="Enter announcement content"
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
        <select
          required
          value={formData.type}
          onChange={(e) => setFormData({...formData, type: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        >
          {announcementTypes.map(type => (
            <option key={type.value} value={type.value}>{type.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
        <select
          required
          value={formData.priority}
          onChange={(e) => setFormData({...formData, priority: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        >
          {priorities.map(priority => (
            <option key={priority.value} value={priority.value}>{priority.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Target Audience</label>
        <select
          required
          value={formData.targetAudience}
          onChange={(e) => setFormData({...formData, targetAudience: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        >
          {targetAudiences.map(audience => (
            <option key={audience.value} value={audience.value}>{audience.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
        <select
          value={formData.status}
          onChange={(e) => setFormData({...formData, status: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        >
          {statusOptions.map(status => (
            <option key={status.value} value={status.value}>{status.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
        <input
          type="date"
          value={formData.startDate}
          onChange={(e) => setFormData({...formData, startDate: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
        <input
          type="date"
          value={formData.endDate}
          onChange={(e) => setFormData({...formData, endDate: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
    </div>
    <div className="flex justify-end gap-3 pt-4">
      <button
        type="button"
        onClick={onCancel}
        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
      >
        Cancel
      </button>
      <button
        type="submit"
        className="px-4 py-2 bg-islamic-600 text-white rounded-lg hover:bg-islamic-700"
      >
        {isEdit ? 'Update Announcement' : 'Create Announcement'}
      </button>
    </div>
  </form>
);

const AnnouncementDetails = ({ announcement, getTypeColor, getPriorityColor, getStatusColor }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-4 pb-4 border-b border-gray-200">
      <div className="w-16 h-16 bg-islamic-100 rounded-lg flex items-center justify-center">
        <Megaphone className="text-islamic-600" size={32} />
      </div>
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{announcement.title}</h3>
        <p className="text-sm text-gray-500">Announcement ID: {announcement.id.slice(-6)}</p>
      </div>
    </div>
    
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <p className="text-sm font-medium text-gray-500">Type</p>
        <span className={`px-2 py-1 text-xs rounded-full ${getTypeColor(announcement.type)}`}>
          {announcementTypes.find(t => t.value === announcement.type)?.label || announcement.type}
        </span>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Priority</p>
        <span className={`px-2 py-1 text-xs rounded-full ${getPriorityColor(announcement.priority)}`}>
          {announcement.priority}
        </span>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Target Audience</p>
        <p className="text-sm text-gray-900">{targetAudiences.find(a => a.value === announcement.targetAudience)?.label || 'All Users'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Status</p>
        <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(announcement.status)}`}>
          {announcement.status}
        </span>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Start Date</p>
        <p className="text-sm text-gray-900">{announcement.startDate || 'Immediately'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">End Date</p>
        <p className="text-sm text-gray-900">{announcement.endDate || 'No end date'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Views</p>
        <p className="text-sm text-gray-900">{announcement.views || 0}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Created</p>
        <p className="text-sm text-gray-900">{announcement.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}</p>
      </div>
    </div>
    
    <div>
      <p className="text-sm font-medium text-gray-500 mb-2">Content</p>
      <div className="bg-gray-50 p-4 rounded-lg">
        <p className="text-sm text-gray-900 whitespace-pre-wrap">{announcement.content}</p>
      </div>
    </div>
  </div>
);

export default AnnouncementsManagement;
