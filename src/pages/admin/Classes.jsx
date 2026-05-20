import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, deleteDoc, addDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { Users, Plus, Search, Edit, Trash2, Eye, BookOpen, Calendar, Filter, Download, GraduationCap } from 'lucide-react';

const ClassesManagement = () => {
  const [classes, setClasses] = useState([]);
  const [filteredClasses, setFilteredClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);
  const [formData, setFormData] = useState({
    className: '',
    section: '',
    grade: '',
    teacherId: '',
    courseId: '',
    academicYear: '',
    maxStudents: '',
    roomNumber: '',
    schedule: '',
    status: 'active'
  });

  const grades = ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'];
  const sections = ['A', 'B', 'C', 'D'];

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const filtered = classes.filter(cls => 
      cls.className?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cls.section?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cls.grade?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cls.teacherName?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredClasses(filtered);
  }, [searchTerm, classes]);

  const fetchData = async () => {
    try {
      // Fetch classes
      const classSnap = await getDocs(collection(db, 'classes'));
      const classesData = classSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setClasses(classesData);

      // Fetch teachers
      const teacherSnap = await getDocs(collection(db, 'user'));
      const teachersData = teacherSnap.docs
        .filter(doc => doc.data().role === 'teacher')
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
      setTeachers(teachersData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddClass = async (e) => {
    e.preventDefault();
    try {
      const teacher = teachers.find(t => t.id === formData.teacherId);
      
      const newClass = {
        className: formData.className,
        section: formData.section,
        grade: formData.grade,
        teacherName: teacher?.name || 'Not Assigned',
        teacherId: formData.teacherId,
        schedule: formData.schedule,
        maxStudents: parseInt(formData.maxStudents) || 30,
        currentStudents: 0,
        status: formData.status,
        createdAt: new Date()
      };
      
      await addDoc(collection(db, 'classes'), newClass);
      setShowAddModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error adding class:', error);
    }
  };

  const handleUpdateClass = async (e) => {
    e.preventDefault();
    try {
      const teacher = teachers.find(t => t.id === formData.teacherId);
      
      const classRef = doc(db, 'classes', selectedClass.id);
      const updateData = {
        className: formData.className,
        section: formData.section,
        grade: formData.grade,
        teacherName: teacher?.name || 'Not Assigned',
        teacherId: formData.teacherId,
        schedule: formData.schedule,
        maxStudents: parseInt(formData.maxStudents) || 30,
        status: formData.status
      };
      await updateDoc(classRef, updateData);
      setShowEditModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error updating class:', error);
    }
  };

  const handleDeleteClass = async (classId) => {
    if (window.confirm('Are you sure you want to delete this class? This will affect student assignments.')) {
      try {
        await deleteDoc(doc(db, 'classes', classId));
        fetchData();
      } catch (error) {
        console.error('Error deleting class:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      className: '',
      section: '',
      grade: '',
      teacherId: '',
      schedule: '',
      maxStudents: '',
      status: 'active'
    });
    setSelectedClass(null);
  };

  const openEditModal = (cls) => {
    setSelectedClass(cls);
    setFormData({
      className: cls.className || '',
      section: cls.section || '',
      grade: cls.grade || '',
      teacherId: cls.teacherId || '',
      schedule: cls.schedule || '',
      maxStudents: cls.maxStudents?.toString() || '',
      status: cls.status || 'active'
    });
    setShowEditModal(true);
  };

  const openViewModal = (cls) => {
    setSelectedClass(cls);
    setShowViewModal(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-16 h-16 border-4 border-islamic-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-islamic-600 to-islamic-700 text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">Classes & Sections Management</h1>
            <p className="text-islamic-100">Create class sections and assign teachers</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-white text-islamic-600 px-4 py-2 rounded-lg font-semibold hover:bg-islamic-50 transition-colors flex items-center gap-2"
          >
            <Plus size={20} />
            Add Class
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard title="Total Classes" value={classes.length} color="blue" />
        <StatCard title="Active Classes" value={classes.filter(c => c.status === 'active').length} color="green" />
        <StatCard title="Total Students" value={classes.reduce((sum, c) => sum + (c.currentStudents || 0), 0)} color="purple" />
        <StatCard title="Teachers Assigned" value={new Set(classes.map(c => c.teacherId)).size} color="orange" />
      </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search classes by name, section, grade, or teacher..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
            />
          </div>
          <button className="px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2">
            <Filter size={20} />
            Filter
          </button>
          <button className="px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2">
            <Download size={20} />
            Export
          </button>
        </div>
      </div>

      {/* Classes Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Class</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Teacher</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Course</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Students</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Schedule</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredClasses.map((cls) => (
                <tr key={cls.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-islamic-100 rounded-lg flex items-center justify-center">
                        <GraduationCap className="text-islamic-600" size={20} />
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{cls.grade} - {cls.section}</div>
                        <div className="text-sm text-gray-500">{cls.className}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {cls.teacherName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {cls.courseName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-gray-900">
                      <Users size={16} className="mr-1" />
                      {cls.currentStudents || 0}/{cls.maxStudents || 30}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {cls.schedule || 'Not set'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      cls.status === 'active' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {cls.status || 'active'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openViewModal(cls)}
                        className="text-islamic-600 hover:text-islamic-900"
                        title="View"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => openEditModal(cls)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Edit"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteClass(cls.id)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredClasses.length === 0 && (
            <div className="text-center py-12">
              <GraduationCap className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No classes found</h3>
              <p className="mt-1 text-sm text-gray-500">Try adjusting your search or add a new class</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Class Modal */}
      {showAddModal && (
        <Modal title="Add New Class" onClose={() => setShowAddModal(false)}>
          <ClassForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleAddClass}
            onCancel={() => setShowAddModal(false)}
            teachers={teachers}
            isEdit={false}
          />
        </Modal>
      )}

      {/* Edit Class Modal */}
      {showEditModal && (
        <Modal title="Edit Class" onClose={() => setShowEditModal(false)}>
          <ClassForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleUpdateClass}
            onCancel={() => setShowEditModal(false)}
            teachers={teachers}
            isEdit={true}
          />
        </Modal>
      )}

      {/* View Class Modal */}
      {showViewModal && selectedClass && (
        <Modal title="Class Details" onClose={() => setShowViewModal(false)}>
          <ClassDetails classData={selectedClass} teachers={teachers} />
        </Modal>
      )}
    </div>
  );
};

const StatCard = ({ title, value, color }) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-islamic-600',
    orange: 'bg-orange-500',
    purple: 'bg-purple-500'
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-md">
      <div className="flex items-center">
        <div className={`${colorClasses[color]} p-3 rounded-lg`}>
          <GraduationCap className="text-white" size={24} />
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

const ClassForm = ({ formData, setFormData, onSubmit, onCancel, teachers, isEdit = false }) => {
  const grades = ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'];
  const sections = ['A', 'B', 'C', 'D'];

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Class Name</label>
          <input
            type="text"
            required
            value={formData.className}
            onChange={(e) => setFormData({...formData, className: e.target.value})}
            placeholder="e.g., Primary Section"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Grade</label>
          <select
            required
            value={formData.grade}
            onChange={(e) => setFormData({...formData, grade: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="">Select Grade</option>
            {grades.map(grade => (
              <option key={grade} value={grade}>{grade}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Section</label>
          <select
            required
            value={formData.section}
            onChange={(e) => setFormData({...formData, section: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="">Select Section</option>
            {sections.map(section => (
              <option key={section} value={section}>{section}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Teacher</label>
          <select
            required
            value={formData.teacherId}
            onChange={(e) => setFormData({...formData, teacherId: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="">Select Teacher</option>
            {teachers.map(teacher => (
              <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
          <input
            type="text"
            required
            value={formData.academicYear}
            onChange={(e) => setFormData({...formData, academicYear: e.target.value})}
            placeholder="e.g., 2024-2025"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Max Students</label>
          <input
            type="number"
            value={formData.maxStudents}
            onChange={(e) => setFormData({...formData, maxStudents: e.target.value})}
            placeholder="30"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Room Number</label>
          <input
            type="text"
            value={formData.roomNumber}
            onChange={(e) => setFormData({...formData, roomNumber: e.target.value})}
            placeholder="e.g., Room 101"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Schedule</label>
          <input
            type="text"
            value={formData.schedule}
            onChange={(e) => setFormData({...formData, schedule: e.target.value})}
            placeholder="e.g., Mon-Wed-Fri, 9AM-12PM"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select
            value={formData.status}
            onChange={(e) => setFormData({...formData, status: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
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
          {isEdit ? 'Update Class' : 'Save Class'}
        </button>
      </div>
    </form>
  );
};

const ClassDetails = ({ classData, teachers }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-4 pb-4 border-b border-gray-200">
      <div className="w-16 h-16 bg-islamic-100 rounded-lg flex items-center justify-center">
        <GraduationCap className="text-islamic-600" size={32} />
      </div>
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{classData.grade} - {classData.section}</h3>
        <p className="text-sm text-gray-500">{classData.className}</p>
      </div>
    </div>
    
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <p className="text-sm font-medium text-gray-500">Teacher</p>
        <p className="text-sm text-gray-900">{classData.teacherName}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Course</p>
        <p className="text-sm text-gray-900">{classData.courseName}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Students</p>
        <p className="text-sm text-gray-900">{classData.currentStudents || 0}/{classData.maxStudents || 30}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Academic Year</p>
        <p className="text-sm text-gray-900">{classData.academicYear}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Room Number</p>
        <p className="text-sm text-gray-900">{classData.roomNumber || 'N/A'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Schedule</p>
        <p className="text-sm text-gray-900">{classData.schedule || 'N/A'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Status</p>
        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
          classData.status === 'active' 
            ? 'bg-green-100 text-green-800' 
            : 'bg-red-100 text-red-800'
        }`}>
          {classData.status || 'active'}
        </span>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Created</p>
        <p className="text-sm text-gray-900">{classData.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}</p>
      </div>
    </div>
  </div>
);

export default ClassesManagement;
