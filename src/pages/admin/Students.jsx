import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, deleteDoc, addDoc, updateDoc, setDoc, query, where } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../services/firebase';
import { Users, Plus, Search, Edit, Trash2, Eye, Mail, Phone, Calendar, Filter, Download, Key, GraduationCap } from 'lucide-react';

const StudentsManagement = () => {
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showClassAssignModal, setShowClassAssignModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [classes, setClasses] = useState([]);
  const [classAssignment, setClassAssignment] = useState({
    grade: '',
    section: '',
    academicYear: new Date().getFullYear().toString()
  });
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    dateOfBirth: '',
    address: '',
    emergencyContact: '',
    course: '',
    status: 'active'
  });

  useEffect(() => {
    fetchStudents();
    fetchClasses();
  }, []);

  useEffect(() => {
    const filtered = students.filter(student => 
      student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.phone?.includes(searchTerm)
    );
    setFilteredStudents(filtered);
  }, [searchTerm, students]);

  const fetchClasses = async () => {
    try {
      const classesSnap = await getDocs(collection(db, 'classes'));
      const classesData = classesSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setClasses(classesData);
    } catch (error) {
      console.error('Error fetching classes:', error);
    }
  };

  const fetchStudents = async () => {
    try {
      const userSnap = await getDocs(collection(db, 'user'));
      const studentsData = userSnap.docs
        .filter(doc => doc.data().role === 'student')
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
      setStudents(studentsData);
      setFilteredStudents(studentsData);
    } catch (error) {
      console.error('Error fetching students:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    try {
      // Step 1: Create user in Firebase Authentication
      const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      const user = userCredential.user;
      
      // Step 2: Create student document in Firestore with the same UID
      const newStudent = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        dateOfBirth: formData.dateOfBirth,
        address: formData.address,
        emergencyContact: formData.emergencyContact,
        course: formData.course,
        status: formData.status,
        role: 'student',
        createdAt: new Date(),
        enrollmentDate: new Date(),
        uid: user.uid // Store the Firebase Auth UID
      };
      
      // Step 3: Save to Firestore using the Auth UID as document ID
      await setDoc(doc(db, 'user', user.uid), newStudent);
      
      // Step 4: Show success message with credentials for admin to give to student
      const credentials = `Student Login Credentials:\n━━━━━━━━━━━━━━━━━━━━\n📧 Email: ${formData.email}\n🔑 Password: ${formData.password}\n━━━━━━━━━━━━━━━━━━━━\nPlease save these credentials and give them to the student.\nThe student can use these to log into their account.`;
      
      // Copy to clipboard for easy sharing
      navigator.clipboard.writeText(`Email: ${formData.email}\nPassword: ${formData.password}`).then(() => {
        alert(`✅ Student "${formData.name}" created successfully!\n\n📋 Credentials copied to clipboard!\n\n${credentials}\n\n💡 You can now paste these credentials to share with the student.`);
      }).catch(() => {
        // Fallback if clipboard doesn't work
        alert(credentials);
      });
      
      setShowAddModal(false);
      resetForm();
      fetchStudents();
    } catch (error) {
      console.error('Error adding student:', error);
      let errorMessage = 'Failed to create student. ';
      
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

  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    try {
      const studentRef = doc(db, 'user', selectedStudent.id);
      await updateDoc(studentRef, formData);
      setShowEditModal(false);
      resetForm();
      fetchStudents();
    } catch (error) {
      console.error('Error updating student:', error);
    }
  };

  const handleDeleteStudent = async (studentId) => {
    if (window.confirm('Are you sure you want to delete this student? This action cannot be undone.')) {
      try {
        await deleteDoc(doc(db, 'user', studentId));
        fetchStudents();
      } catch (error) {
        console.error('Error deleting student:', error);
      }
    }
  };

  const openClassAssignModal = (student) => {
    setSelectedStudent(student);
    // Check if student already has a class assignment
    const existingEnrollment = student.enrollments?.[0] || {};
    setClassAssignment({
      grade: existingEnrollment.grade || '',
      section: existingEnrollment.section || '',
      academicYear: existingEnrollment.academicYear || new Date().getFullYear().toString()
    });
    setShowClassAssignModal(true);
  };

  const handleClassAssignment = async (e) => {
    e.preventDefault();
    try {
      if (!selectedStudent) return;

      // Create or update enrollment record
      const enrollmentData = {
        studentId: selectedStudent.id,
        studentName: selectedStudent.name,
        grade: classAssignment.grade,
        section: classAssignment.section,
        className: `${classAssignment.grade} - ${classAssignment.section}`,
        academicYear: classAssignment.academicYear,
        enrollmentDate: new Date(),
        status: 'active'
      };

      // Check if enrollment already exists
      const existingEnrollmentQuery = query(
        collection(db, 'enrollments'),
        where('studentId', '==', selectedStudent.id)
      );
      const existingEnrollmentSnap = await getDocs(existingEnrollmentQuery);

      if (!existingEnrollmentSnap.empty) {
        // Update existing enrollment
        const enrollmentDoc = existingEnrollmentSnap.docs[0];
        await updateDoc(doc(db, 'enrollments', enrollmentDoc.id), enrollmentData);
      } else {
        // Create new enrollment
        await addDoc(collection(db, 'enrollments'), enrollmentData);
      }

      // Update student record with class info
      await updateDoc(doc(db, 'user', selectedStudent.id), {
        grade: classAssignment.grade,
        section: classAssignment.section,
        className: enrollmentData.className,
        lastUpdated: new Date()
      });

      alert(`✅ Successfully assigned ${selectedStudent.name} to Class ${classAssignment.grade} - ${classAssignment.section}!`);
      setShowClassAssignModal(false);
      fetchStudents();
    } catch (error) {
      console.error('Error assigning class:', error);
      alert('❌ Error assigning class. Please try again.');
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
      emergencyContact: '',
      grade: '',
      section: '',
      className: '',
      status: 'active'
    });
    setSelectedStudent(null);
  };

  const openEditModal = (student) => {
    setSelectedStudent(student);
    setFormData({
      name: student.name || '',
      email: student.email || '',
      password: '', // Don't pre-fill password for security
      phone: student.phone || '',
      dateOfBirth: student.dateOfBirth || '',
      address: student.address || '',
      emergencyContact: student.emergencyContact || '',
      grade: student.grade || '',
      section: student.section || '',
      className: student.className || '',
      status: student.status || 'active'
    });
    setShowEditModal(true);
  };

  const openViewModal = (student) => {
    setSelectedStudent(student);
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
            <h1 className="text-2xl font-bold mb-2">Students Management</h1>
            <p className="text-islamic-100">Manage student enrollment and information</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-white text-islamic-600 px-4 py-2 rounded-lg font-semibold hover:bg-islamic-50 transition-colors flex items-center gap-2"
          >
            <Plus size={20} />
            Add Student with Login
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard title="Total Students" value={students.length} color="blue" />
        <StatCard title="Active Students" value={students.filter(s => s.status === 'active').length} color="green" />
        <StatCard title="Inactive Students" value={students.filter(s => s.status === 'inactive').length} color="red" />
        <StatCard title="New This Month" value={students.filter(s => {
          const createdAt = s.createdAt?.toDate();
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
              placeholder="Search students by name, email, or phone..."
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

      {/* Students Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Class</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredStudents.map((student) => (
                <tr key={student.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-islamic-100 rounded-full flex items-center justify-center">
                        <Users className="text-islamic-600" size={20} />
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{student.name}</div>
                        <div className="text-sm text-gray-500">ID: {student.id.slice(-6)}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{student.email}</div>
                    <div className="text-sm text-gray-500">{student.phone || 'N/A'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div className="flex items-center gap-2">
                      <span>{student.className || student.grade ? `${student.grade || ''} - ${student.section || ''}`.trim() : 'Not Assigned'}</span>
                      {(!student.className || !student.grade) && (
                        <span className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded-full">Needs Assignment</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      student.status === 'active' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {student.status || 'active'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openViewModal(student)}
                        className="text-islamic-600 hover:text-islamic-900"
                        title="View"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => openEditModal(student)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Edit"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => openClassAssignModal(student)}
                        className="text-green-600 hover:text-green-900"
                        title="Assign Class"
                      >
                        <GraduationCap size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteStudent(student.id)}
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
          {filteredStudents.length === 0 && (
            <div className="text-center py-12">
              <Users className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No students found</h3>
              <p className="mt-1 text-sm text-gray-500">Try adjusting your search or filter criteria</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Student Modal */}
      {showAddModal && (
        <Modal title="Add New Student" onClose={() => setShowAddModal(false)}>
          <StudentForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleAddStudent}
            onCancel={() => setShowAddModal(false)}
            isEdit={false}
          />
        </Modal>
      )}

      {/* Edit Student Modal */}
      {showEditModal && (
        <Modal title="Edit Student" onClose={() => setShowEditModal(false)}>
          <StudentForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleUpdateStudent}
            onCancel={() => setShowEditModal(false)}
            isEdit={true}
          />
        </Modal>
      )}

      {/* View Student Modal */}
      {showViewModal && selectedStudent && (
        <Modal title="Student Details" onClose={() => setShowViewModal(false)}>
          <StudentDetails student={selectedStudent} />
        </Modal>
      )}

      {/* Class Assignment Modal */}
      <ClassAssignmentModal
        show={showClassAssignModal}
        onClose={() => setShowClassAssignModal(false)}
        student={selectedStudent}
        classAssignment={classAssignment}
        setClassAssignment={setClassAssignment}
        onSubmit={handleClassAssignment}
      />
    </div>
  );
};

const StatCard = ({ title, value, color }) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-islamic-600',
    red: 'bg-red-500',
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

const StudentForm = ({ formData, setFormData, onSubmit, onCancel, isEdit = false }) => {
  const grades = ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'];
  const sections = ['A', 'B', 'C', 'D'];

  return (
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
        <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
        <input
          type="date"
          value={formData.dateOfBirth}
          onChange={(e) => setFormData({...formData, dateOfBirth: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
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
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact</label>
        <input
          type="tel"
          value={formData.emergencyContact}
          onChange={(e) => setFormData({...formData, emergencyContact: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Grade</label>
          <select
            value={formData.grade || ''}
            onChange={(e) => setFormData({...formData, grade: e.target.value, className: e.target.value ? `${e.target.value} - ${formData.section || 'A'}` : ''})}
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
            value={formData.section || ''}
            onChange={(e) => setFormData({...formData, section: e.target.value, className: formData.grade ? `${formData.grade} - ${e.target.value}` : ''})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="">Select Section</option>
            {sections.map(section => (
              <option key={section} value={section}>{section}</option>
            ))}
          </select>
        </div>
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
    {!isEdit && (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <p className="text-sm text-blue-800">
          <strong>📋 Workflow:</strong><br/>
          1. You create the student account with email & password<br/>
          2. System creates Firebase Authentication account<br/>
          3. You get the login credentials to share with student<br/>
          4. Student uses these credentials to log in later<br/>
          <br/>
          <strong>💡 Tip:</strong> Make the password simple for students to remember (e.g., student123)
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
        {isEdit ? 'Update Student' : 'Save Student'}
      </button>
    </div>
  </form>
  );
};

const StudentDetails = ({ student }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-4 pb-4 border-b border-gray-200">
      <div className="w-16 h-16 bg-islamic-100 rounded-full flex items-center justify-center">
        <Users className="text-islamic-600" size={32} />
      </div>
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{student.name}</h3>
        <p className="text-sm text-gray-500">Student ID: {student.id.slice(-6)}</p>
      </div>
    </div>
    
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <p className="text-sm font-medium text-gray-500">Email</p>
        <p className="text-sm text-gray-900">{student.email}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Phone</p>
        <p className="text-sm text-gray-900">{student.phone || 'N/A'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Date of Birth</p>
        <p className="text-sm text-gray-900">{student.dateOfBirth || 'N/A'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Class</p>
        <p className="text-sm text-gray-900">{student.className || 'Not Assigned'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Status</p>
        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
          student.status === 'active' 
            ? 'bg-green-100 text-green-800' 
            : 'bg-red-100 text-red-800'
        }`}>
          {student.status || 'active'}
        </span>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Emergency Contact</p>
        <p className="text-sm text-gray-900">{student.emergencyContact || 'N/A'}</p>
      </div>
      <div className="md:col-span-2">
        <p className="text-sm font-medium text-gray-500">Address</p>
        <p className="text-sm text-gray-900">{student.address || 'N/A'}</p>
      </div>
    </div>
  </div>
);

const ClassAssignmentModal = ({ 
  show, 
  onClose, 
  student, 
  classAssignment, 
  setClassAssignment, 
  onSubmit 
}) => {
  if (!show || !student) return null;

  const grades = ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'];
  const sections = ['A', 'B', 'C', 'D'];
  const academicYears = [
    (new Date().getFullYear()).toString(),
    (new Date().getFullYear() + 1).toString(),
    (new Date().getFullYear() - 1).toString()
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-md w-full">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Assign Class</h2>
              <p className="text-sm text-gray-600 mt-1">
                Assign {student.name} to a class
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              ×
            </button>
          </div>
        </div>
        
        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-islamic-100 rounded-full flex items-center justify-center">
                <Users className="text-islamic-600" size={20} />
              </div>
              <div>
                <p className="font-medium text-gray-900">{student.name}</p>
                <p className="text-sm text-gray-600">{student.email}</p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Grade</label>
            <select
              value={classAssignment.grade}
              onChange={(e) => setClassAssignment({...classAssignment, grade: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
              required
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
              value={classAssignment.section}
              onChange={(e) => setClassAssignment({...classAssignment, section: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
              required
            >
              <option value="">Select Section</option>
              {sections.map(section => (
                <option key={section} value={section}>Section {section}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
            <select
              value={classAssignment.academicYear}
              onChange={(e) => setClassAssignment({...classAssignment, academicYear: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
              required
            >
              <option value="">Select Year</option>
              {academicYears.map(year => (
                <option key={year} value={year}>{year}-{parseInt(year) + 1}</option>
              ))}
            </select>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-800">
              <strong>📋 Note:</strong><br/>
              • This will create/update the student's enrollment record<br/>
              • The student will see this class in their dashboard<br/>
              • Teachers assigned to this class will see this student
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-islamic-600 text-white rounded-lg hover:bg-islamic-700"
            >
              Assign Class
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StudentsManagement;
