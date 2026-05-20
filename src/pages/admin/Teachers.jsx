import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, deleteDoc, addDoc, updateDoc, setDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../services/firebase';
import { Users, Plus, Search, Edit, Trash2, Eye, Mail, Phone, Calendar, Filter, Download, BookOpen, Award } from 'lucide-react';

const TeachersManagement = () => {
  const [teachers, setTeachers] = useState([]);
  const [filteredTeachers, setFilteredTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    dateOfBirth: '',
    address: '',
    qualification: '',
    experience: '',
    specialization: '',
    subjects: '',
    status: 'active'
  });

  useEffect(() => {
    fetchTeachers();
  }, []);

  useEffect(() => {
    const filtered = teachers.filter(teacher => 
      teacher.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      teacher.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      teacher.specialization?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredTeachers(filtered);
  }, [searchTerm, teachers]);

  const fetchTeachers = async () => {
    try {
      const userSnap = await getDocs(collection(db, 'user'));
      const teachersData = userSnap.docs
        .filter(doc => doc.data().role === 'teacher')
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
      setTeachers(teachersData);
      setFilteredTeachers(teachersData);
    } catch (error) {
      console.error('Error fetching teachers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTeacher = async (e) => {
    e.preventDefault();
    try {
      // Step 1: Create user in Firebase Authentication
      const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      const user = userCredential.user;
      
      // Step 2: Create teacher document in Firestore with the same UID
      const newTeacher = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        dateOfBirth: formData.dateOfBirth,
        address: formData.address,
        qualification: formData.qualification,
        experience: formData.experience,
        specialization: formData.specialization,
        subjects: formData.subjects,
        status: formData.status,
        role: 'teacher',
        createdAt: new Date(),
        joiningDate: new Date(),
        uid: user.uid
      };
      
      // Step 3: Save to Firestore using the Auth UID as document ID
      await setDoc(doc(db, 'user', user.uid), newTeacher);
      
      // Step 4: Show success message with credentials for admin to give to teacher
      const credentials = `Teacher Login Credentials:\n━━━━━━━━━━━━━━━━━━━━\n📧 Email: ${formData.email}\n🔑 Password: ${formData.password}\n━━━━━━━━━━━━━━━━━━━━\nPlease save these credentials and give them to the teacher.\nThe teacher can use these to log into their account.`;
      
      // Copy to clipboard for easy sharing
      navigator.clipboard.writeText(`Email: ${formData.email}\nPassword: ${formData.password}`).then(() => {
        alert(`✅ Teacher "${formData.name}" created successfully!\n\n📋 Credentials copied to clipboard!\n\n${credentials}\n\n💡 You can now paste these credentials to share with the teacher.`);
      }).catch(() => {
        // Fallback if clipboard doesn't work
        alert(credentials);
      });
      
      setShowAddModal(false);
      resetForm();
      fetchTeachers();
    } catch (error) {
      console.error('Error adding teacher:', error);
      let errorMessage = 'Failed to create teacher. ';
      
      if (error.code === 'auth/email-already-in-use') {
        errorMessage += 'This email is already registered.';
      } else if (error.code === 'auth/weak-password') {
        errorMessage += 'Password should be at least 6 characters.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage += 'Invalid email address.';
      } else {
        errorMessage += error.message;
      }
      
      alert(errorMessage);
    }
  };

  const handleUpdateTeacher = async (e) => {
    e.preventDefault();
    try {
      const teacherRef = doc(db, 'user', selectedTeacher.id);
      const updateData = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        dateOfBirth: formData.dateOfBirth,
        address: formData.address,
        qualification: formData.qualification,
        experience: formData.experience,
        specialization: formData.specialization,
        subjects: formData.subjects,
        status: formData.status
      };
      await updateDoc(teacherRef, updateData);
      setShowEditModal(false);
      resetForm();
      fetchTeachers();
    } catch (error) {
      console.error('Error updating teacher:', error);
    }
  };

  const handleDeleteTeacher = async (teacherId) => {
    if (window.confirm('Are you sure you want to delete this teacher? This will also remove their login access.')) {
      try {
        await deleteDoc(doc(db, 'user', teacherId));
        fetchTeachers();
      } catch (error) {
        console.error('Error deleting teacher:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      password: '',
      phone: '',
      dateOfBirth: '',
      address: '',
      qualification: '',
      experience: '',
      specialization: '',
      subjects: '',
      status: 'active'
    });
    setSelectedTeacher(null);
  };

  const openEditModal = (teacher) => {
    setSelectedTeacher(teacher);
    setFormData({
      name: teacher.name || '',
      email: teacher.email || '',
      password: '', // Don't pre-fill password for security
      phone: teacher.phone || '',
      dateOfBirth: teacher.dateOfBirth || '',
      address: teacher.address || '',
      qualification: teacher.qualification || '',
      experience: teacher.experience || '',
      specialization: teacher.specialization || '',
      subjects: teacher.subjects || '',
      status: teacher.status || 'active'
    });
    setShowEditModal(true);
  };

  const openViewModal = (teacher) => {
    setSelectedTeacher(teacher);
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
            <h1 className="text-2xl font-bold mb-2">Teachers Management</h1>
            <p className="text-islamic-100">Manage teaching staff and their credentials</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-white text-islamic-600 px-4 py-2 rounded-lg font-semibold hover:bg-islamic-50 transition-colors flex items-center gap-2"
          >
            <Plus size={20} />
            Add Teacher
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard title="Total Teachers" value={teachers.length} color="blue" />
        <StatCard title="Active Teachers" value={teachers.filter(t => t.status === 'active').length} color="green" />
        <StatCard title="On Leave" value={teachers.filter(t => t.status === 'onleave').length} color="orange" />
        <StatCard title="New This Month" value={teachers.filter(t => {
          const createdAt = t.createdAt?.toDate();
          return createdAt && createdAt.getMonth() === new Date().getMonth();
        }).length} color="purple" />
      </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search teachers by name, email, or specialization..."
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

      {/* Teachers Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Teacher</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Specialization</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Experience</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredTeachers.map((teacher) => (
                <tr key={teacher.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                        <Users className="text-purple-600" size={20} />
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{teacher.name}</div>
                        <div className="text-sm text-gray-500">ID: {teacher.id.slice(-6)}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{teacher.email}</div>
                    <div className="text-sm text-gray-500">{teacher.phone || 'N/A'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {teacher.specialization || 'Not specified'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {teacher.experience || '0 years'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      teacher.status === 'active' 
                        ? 'bg-green-100 text-green-800' 
                        : teacher.status === 'onleave'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {teacher.status || 'active'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openViewModal(teacher)}
                        className="text-islamic-600 hover:text-islamic-900"
                        title="View"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => openEditModal(teacher)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Edit"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteTeacher(teacher.id)}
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
          {filteredTeachers.length === 0 && (
            <div className="text-center py-12">
              <Users className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No teachers found</h3>
              <p className="mt-1 text-sm text-gray-500">Try adjusting your search or add a new teacher</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Teacher Modal */}
      {showAddModal && (
        <Modal title="Add New Teacher" onClose={() => setShowAddModal(false)}>
          <TeacherForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleAddTeacher}
            onCancel={() => setShowAddModal(false)}
            isEdit={false}
          />
        </Modal>
      )}

      {/* Edit Teacher Modal */}
      {showEditModal && (
        <Modal title="Edit Teacher" onClose={() => setShowEditModal(false)}>
          <TeacherForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleUpdateTeacher}
            onCancel={() => setShowEditModal(false)}
            isEdit={true}
          />
        </Modal>
      )}

      {/* View Teacher Modal */}
      {showViewModal && selectedTeacher && (
        <Modal title="Teacher Details" onClose={() => setShowViewModal(false)}>
          <TeacherDetails teacher={selectedTeacher} />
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
          <Users className="text-white" size={24} />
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

const TeacherForm = ({ formData, setFormData, onSubmit, onCancel, isEdit = false }) => (
  <form onSubmit={onSubmit} className="space-y-4">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
        <input
          type="text"
          required
          value={formData.name}
          onChange={(e) => setFormData({...formData, name: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
        <input
          type="email"
          required
          value={formData.email}
          onChange={(e) => setFormData({...formData, email: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Password {isEdit && <span className="text-gray-500">(Leave empty to keep current)</span>}
        </label>
        <input
          type="password"
          required={!isEdit}
          value={formData.password}
          onChange={(e) => setFormData({...formData, password: e.target.value})}
          placeholder={isEdit ? "Leave empty to keep current password" : "Enter password"}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
        <input
          type="tel"
          value={formData.phone}
          onChange={(e) => setFormData({...formData, phone: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Qualification</label>
        <input
          type="text"
          value={formData.qualification}
          onChange={(e) => setFormData({...formData, qualification: e.target.value})}
          placeholder="e.g., B.A. Islamic Studies"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Experience</label>
        <input
          type="text"
          value={formData.experience}
          onChange={(e) => setFormData({...formData, experience: e.target.value})}
          placeholder="e.g., 5 years"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Specialization</label>
        <input
          type="text"
          value={formData.specialization}
          onChange={(e) => setFormData({...formData, specialization: e.target.value})}
          placeholder="e.g., Quranic Studies"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Subjects</label>
        <input
          type="text"
          value={formData.subjects}
          onChange={(e) => setFormData({...formData, subjects: e.target.value})}
          placeholder="e.g., Quran, Arabic, Islamic Studies"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
        <input
          type="date"
          value={formData.dateOfBirth}
          onChange={(e) => setFormData({...formData, dateOfBirth: e.target.value})}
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
          <option value="onleave">On Leave</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>
      <div className="md:col-span-2">
        <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
        <input
          type="text"
          value={formData.address}
          onChange={(e) => setFormData({...formData, address: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
    </div>
    {!isEdit && (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <p className="text-sm text-blue-800">
          <strong>📋 Workflow:</strong><br/>
          1. You create the teacher account with email & password<br/>
          2. System creates Firebase Authentication account<br/>
          3. You get the login credentials to share with teacher<br/>
          4. Teacher uses these credentials to log in later<br/>
          <br/>
          <strong>💡 Tip:</strong> Make the password simple for teachers to remember (e.g., teacher123)
        </p>
      </div>
    )}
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
        {isEdit ? 'Update Teacher' : 'Save Teacher'}
      </button>
    </div>
  </form>
);

const TeacherDetails = ({ teacher }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-4 pb-4 border-b border-gray-200">
      <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center">
        <Users className="text-purple-600" size={32} />
      </div>
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{teacher.name}</h3>
        <p className="text-sm text-gray-500">Teacher ID: {teacher.id.slice(-6)}</p>
      </div>
    </div>
    
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <p className="text-sm font-medium text-gray-500">Email</p>
        <p className="text-sm text-gray-900">{teacher.email}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Phone</p>
        <p className="text-sm text-gray-900">{teacher.phone || 'N/A'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Qualification</p>
        <p className="text-sm text-gray-900">{teacher.qualification || 'N/A'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Experience</p>
        <p className="text-sm text-gray-900">{teacher.experience || 'N/A'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Specialization</p>
        <p className="text-sm text-gray-900">{teacher.specialization || 'N/A'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Subjects</p>
        <p className="text-sm text-gray-900">{teacher.subjects || 'N/A'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Date of Birth</p>
        <p className="text-sm text-gray-900">{teacher.dateOfBirth || 'N/A'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Status</p>
        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
          teacher.status === 'active' 
            ? 'bg-green-100 text-green-800' 
            : teacher.status === 'onleave'
            ? 'bg-yellow-100 text-yellow-800'
            : 'bg-red-100 text-red-800'
        }`}>
          {teacher.status || 'active'}
        </span>
      </div>
      <div className="md:col-span-2">
        <p className="text-sm font-medium text-gray-500">Address</p>
        <p className="text-sm text-gray-900">{teacher.address || 'N/A'}</p>
      </div>
    </div>
  </div>
);

export default TeachersManagement;
