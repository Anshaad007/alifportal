import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, updateDoc, arrayUnion, arrayRemove, query, where, addDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Users, Plus, Search, UserPlus, UserMinus, BookOpen, GraduationCap, AlertCircle, Calendar, Clock, Edit2, Trash2 } from 'lucide-react';

const TeacherClassManagement = () => {
  const { currentUser } = useAuth();
  const [teacherClasses, setTeacherClasses] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [activeTab, setActiveTab] = useState('classes'); // 'classes' or 'schedule'
  const [classSchedules, setClassSchedules] = useState([]);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    dayOfWeek: '',
    startTime: '',
    endTime: '',
    classroom: '',
    subject: ''
  });

  useEffect(() => {
    fetchTeacherData();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      fetchStudentsForClass();
      fetchClassSchedules();
    }
  }, [selectedClass]);

  const getSelectedClassLabel = () => {
    if (!selectedClass) return '';
    return (
      selectedClass.className ||
      `${selectedClass.grade || ''}${selectedClass.section ? ` - ${selectedClass.section}` : ''}`.trim()
    );
  };

  const fetchTeacherData = async () => {
    try {
      // Fetch classes assigned to current teacher from Firestore
      const classesQuery = query(
        collection(db, 'classes'),
        where('teacherId', '==', currentUser?.uid || 'teacher1')
      );
      const classesSnap = await getDocs(classesQuery);
      const classesData = classesSnap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      }));
      setTeacherClasses(classesData);
      console.log('Teacher classes fetched:', classesData.length);

      // Fetch all students
      const studentSnap = await getDocs(collection(db, 'user'));
      const studentsData = studentSnap.docs
        .filter(doc => doc.data().role === 'student')
        .map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            name: data.name || data.fullName || data.displayName || data.studentName || '',
            email: data.email || ''
          };
        });
      setAllStudents(studentsData);
      console.log('All students fetched:', studentsData.length);

    } catch (error) {
      console.error('Error fetching teacher data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentsForClass = async () => {
    if (!selectedClass) return;

    try {
      // Ensure allStudents is available, if not fetch it
      if (allStudents.length === 0) {
        const studentSnap = await getDocs(collection(db, 'user'));
        const studentsData = studentSnap.docs
          .filter(doc => doc.data().role === 'student')
          .map(doc => {
            const data = doc.data();
            return {
              id: doc.id,
              ...data,
              name: data.name || data.fullName || data.displayName || data.studentName || '',
              email: data.email || ''
            };
          });
        setAllStudents(studentsData);
        
        // Now filter with fresh data - handle case where enrolledStudentIds might not exist
        const enrolledIds = selectedClass.enrolledStudentIds || [];
        console.log('Processing class with enrolled IDs:', enrolledIds);
        
        const enrolled = enrolledIds.length > 0 
          ? studentsData.filter(student => enrolledIds.includes(student.id))
          : [];
        setEnrolledStudents(enrolled);

        const available = enrolledIds.length > 0
          ? studentsData.filter(student => !enrolledIds.includes(student.id))
          : studentsData; // If no enrolled students, all are available
        setAvailableStudents(available);
      } else {
        // Use existing allStudents data
        const enrolledIds = selectedClass.enrolledStudentIds || [];
        console.log('Processing class with enrolled IDs:', enrolledIds);
        
        const enrolled = enrolledIds.length > 0 
          ? allStudents.filter(student => enrolledIds.includes(student.id))
          : [];
        setEnrolledStudents(enrolled);

        const available = enrolledIds.length > 0
          ? allStudents.filter(student => !enrolledIds.includes(student.id))
          : allStudents; // If no enrolled students, all are available
        setAvailableStudents(available);
      }

      console.log('Enrolled students:', enrolledStudents.length);
      console.log('Available students:', availableStudents.length);
      console.log('Class enrolled IDs:', selectedClass.enrolledStudentIds);

    } catch (error) {
      console.error('Error fetching students for class:', error);
    }
  };

  const fetchClassSchedules = async () => {
    if (!selectedClass) return;
    if (!currentUser?.uid) return;

    try {
      // Query by teacherId first (simple + reliable), then filter by class
      const schedulesQuery = query(
        collection(db, 'schedules'),
        where('teacherId', '==', currentUser.uid)
      );
      const schedulesSnap = await getDocs(schedulesQuery);
      const schedulesData = schedulesSnap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      }));

      const classLabel = getSelectedClassLabel();
      const filtered = schedulesData.filter((s) =>
        s.classId === selectedClass.id || (classLabel && s.className === classLabel)
      );
      setClassSchedules(filtered);
    } catch (error) {
      console.error('Error fetching class schedules:', error);
    }
  };

  const filteredAvailableStudents = React.useMemo(() => {
    const term = (searchTerm || '').trim().toLowerCase();
    if (!term) return availableStudents;
    return availableStudents.filter((student) => {
      const name = (student.name || '').toLowerCase();
      const email = (student.email || '').toLowerCase();
      return name.includes(term) || email.includes(term);
    });
  }, [availableStudents, searchTerm]);

  const filteredEnrolledStudents = React.useMemo(() => {
    const term = (searchTerm || '').trim().toLowerCase();
    if (!term) return enrolledStudents;
    return enrolledStudents.filter((student) => {
      const name = (student.name || '').toLowerCase();
      const email = (student.email || '').toLowerCase();
      return name.includes(term) || email.includes(term);
    });
  }, [enrolledStudents, searchTerm]);

  const handleAddStudents = async () => {
    if (!selectedClass || selectedStudents.length === 0) return;

    try {
      const classRef = doc(db, 'classes', selectedClass.id);
      
      // Add students to the class
      await updateDoc(classRef, {
        enrolledStudentIds: arrayUnion(...selectedStudents),
        currentStudents: selectedClass.currentStudents + selectedStudents.length
      });

      // Update class data locally
      setSelectedClass(prev => ({
        ...prev,
        enrolledStudentIds: [...(prev.enrolledStudentIds || []), ...selectedStudents],
        currentStudents: prev.currentStudents + selectedStudents.length
      }));

      // Refresh students list
      await fetchStudentsForClass();
      
      setSelectedStudents([]);
      setShowAddStudentModal(false);
      alert(`${selectedStudents.length} student(s) added successfully!`);
    } catch (error) {
      console.error('Error adding students:', error);
      alert('Error adding students. Please try again.');
    }
  };

  const handleRemoveStudent = async (studentId) => {
    if (!selectedClass) return;

    if (window.confirm('Are you sure you want to remove this student from the class?')) {
      try {
        const classRef = doc(db, 'classes', selectedClass.id);
        
        // Remove student from the class
        await updateDoc(classRef, {
          enrolledStudentIds: arrayRemove(studentId),
          currentStudents: Math.max(0, selectedClass.currentStudents - 1)
        });

        // Update class data locally
        setSelectedClass(prev => ({
          ...prev,
          enrolledStudentIds: prev.enrolledStudentIds.filter(id => id !== studentId),
          currentStudents: Math.max(0, prev.currentStudents - 1)
        }));

        // Refresh students list
        await fetchStudentsForClass();
        
        alert('Student removed successfully!');
      } catch (error) {
        console.error('Error removing student:', error);
        alert('Error removing student. Please try again.');
      }
    }
  };

  const toggleStudentSelection = (studentId) => {
    setSelectedStudents(prev => 
      prev.includes(studentId) 
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  // Schedule management functions
  const openScheduleModal = () => {
    setScheduleForm({
      dayOfWeek: '',
      startTime: '',
      endTime: '',
      classroom: '',
      subject: ''
    });
    setShowScheduleModal(true);
  };

  const closeScheduleModal = () => {
    setShowScheduleModal(false);
    setScheduleForm({
      dayOfWeek: '',
      startTime: '',
      endTime: '',
      classroom: '',
      subject: ''
    });
  };

  const handleAddSchedule = async () => {
    if (!selectedClass || !scheduleForm.dayOfWeek || !scheduleForm.startTime || !scheduleForm.endTime) {
      alert('Please fill in all required fields');
      return;
    }

    if (!currentUser?.uid) {
      alert('Please log in again and try.');
      return;
    }

    const classLabel = getSelectedClassLabel();

    try {
      await addDoc(collection(db, 'schedules'), {
        classId: selectedClass.id,
        teacherId: currentUser.uid,
        className: classLabel,
        subject: scheduleForm.subject || classLabel,
        dayOfWeek: scheduleForm.dayOfWeek,
        startTime: scheduleForm.startTime,
        endTime: scheduleForm.endTime,
        classroom: scheduleForm.classroom,
        createdAt: new Date().toISOString()
      });

      await fetchClassSchedules();
      closeScheduleModal();
      alert('Schedule added successfully!');
    } catch (error) {
      console.error('Error adding schedule:', error);
      alert('Error adding schedule. Please try again.');
    }
  };

  const handleDeleteSchedule = async (scheduleId) => {
    if (window.confirm('Are you sure you want to delete this schedule?')) {
      try {
        await deleteDoc(doc(db, 'schedules', scheduleId));
        await fetchClassSchedules();
        alert('Schedule deleted successfully!');
      } catch (error) {
        console.error('Error deleting schedule:', error);
        alert('Error deleting schedule. Please try again.');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">Class Management</h1>
            <p className="text-purple-100">Manage student enrollment in your assigned classes</p>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="bg-white rounded-xl shadow-md p-2">
        <div className="flex space-x-1">
          <button
            onClick={() => setActiveTab('classes')}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
              activeTab === 'classes'
                ? 'bg-purple-600 text-white'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Users size={18} />
              Classes
            </div>
          </button>
          <button
            onClick={() => setActiveTab('schedule')}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
              activeTab === 'schedule'
                ? 'bg-purple-600 text-white'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Calendar size={18} />
              Schedule
            </div>
          </button>
        </div>
      </div>

      {/* Teacher's Classes */}
      {activeTab === 'classes' && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Your Assigned Classes</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teacherClasses.map((cls) => (
              <ClassCard 
                key={cls.id}
                classData={cls}
                onSelect={() => setSelectedClass(cls)}
                isSelected={selectedClass?.id === cls.id}
              />
            ))}
          </div>
        </div>
      )}

      {/* Classes Tab Content - Selected Class Details */}
      {activeTab === 'classes' && selectedClass && (
        <>
          {/* Class Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard 
              title="Enrolled Students" 
              value={`${selectedClass.currentStudents}/${selectedClass.maxStudents}`} 
              color="blue" 
            />
            <StatCard 
              title="Available Seats" 
              value={selectedClass.maxStudents - selectedClass.currentStudents} 
              color="green" 
            />
            <StatCard 
              title="Enrollment Rate" 
              value={`${Math.round((selectedClass.currentStudents / selectedClass.maxStudents) * 100)}%`} 
              color="purple" 
            />
          </div>

          {/* Student Management */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">
                  {selectedClass.grade} - {selectedClass.section}
                </h3>
                <p className="text-sm text-gray-600">{selectedClass.className}</p>
              </div>
              <button
                onClick={() => setShowAddStudentModal(true)}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
              >
                <UserPlus size={16} />
                Add Students
              </button>
            </div>

            {/* Search */}
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Search students..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Enrolled Students */}
            <div className="mb-6">
              <h4 className="text-md font-semibold text-gray-700 mb-3">Enrolled Students ({filteredEnrolledStudents.length})</h4>
              <div className="space-y-2">
                {filteredEnrolledStudents.map((student) => (
                  <StudentRow
                    key={student.id}
                    student={student}
                    isEnrolled={true}
                    onRemove={() => handleRemoveStudent(student.id)}
                  />
                ))}
                {filteredEnrolledStudents.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <Users className="mx-auto h-12 w-12 text-gray-300" />
                    <p>No students enrolled in this class yet.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Schedule Tab */}
      {activeTab === 'schedule' && (
        <div className="space-y-6">
          {selectedClass ? (
            <>
              {/* Class Schedule Header */}
              <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-800">
                      Schedule for {getSelectedClassLabel()}
                    </h2>
                    <p className="text-sm text-gray-600">
                      Manage class timetable and schedule
                    </p>
                  </div>
                  <button
                    onClick={openScheduleModal}
                    className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2"
                  >
                    <Plus size={18} />
                    Add Schedule
                  </button>
                </div>

                {/* Schedule List */}
                {classSchedules.length > 0 ? (
                  <div className="space-y-3">
                    {classSchedules.map((schedule) => (
                      <div key={schedule.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="bg-purple-100 p-3 rounded-lg">
                              <Calendar className="text-purple-600" size={20} />
                            </div>
                            <div>
                              <h4 className="font-semibold text-gray-900">{schedule.subject}</h4>
                              <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                                <span className="flex items-center gap-1">
                                  <Clock size={14} />
                                  {schedule.dayOfWeek} {schedule.startTime} - {schedule.endTime}
                                </span>
                                <span>📍 {schedule.classroom}</span>
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => handleDeleteSchedule(schedule.id)}
                            className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete schedule"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="mx-auto text-gray-400 mb-3" size={48} />
                    <p className="text-gray-600">No schedules found for this class</p>
                    <p className="text-sm text-gray-500 mt-1">
                      Click "Add Schedule" to create a new class schedule
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="bg-white rounded-xl shadow-md p-6 text-center">
              <Calendar className="mx-auto text-gray-400 mb-3" size={48} />
              <p className="text-gray-600">Please select a class to manage its schedule</p>
            </div>
          )}
        </div>
      )}

      {/* Add Students Modal */}
      {showAddStudentModal && (
        <Modal title="Add Students to Class" onClose={() => setShowAddStudentModal(false)}>
          <div className="space-y-4">
            <div className="mb-4">
              <p className="text-sm text-gray-600">
                Select students to add to <strong>{selectedClass?.grade} - {selectedClass?.section}</strong>
              </p>
              <p className="text-xs text-gray-500">
                Available seats: {selectedClass?.maxStudents - selectedClass?.currentStudents}
              </p>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2">
              {filteredAvailableStudents.map((student) => (
                <div
                  key={student.id}
                  onClick={() => toggleStudentSelection(student.id)}
                  className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-colors ${
                    selectedStudents.includes(student.id)
                      ? 'border-purple-600 bg-purple-50'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={selectedStudents.includes(student.id)}
                      onChange={() => toggleStudentSelection(student.id)}
                      className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                    />
                    <div>
                      <p className="font-medium text-gray-900">{student.name}</p>
                      <p className="text-sm text-gray-500">{student.email}</p>
                    </div>
                  </div>
                  <div className="text-sm text-gray-500">
                    {student.course || 'No course assigned'}
                  </div>
                </div>
              ))}
              {filteredAvailableStudents.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <AlertCircle className="mx-auto h-12 w-12 text-gray-300" />
                  <p>No available students to add.</p>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center pt-4 border-t">
              <span className="text-sm text-gray-600">
                {selectedStudents.length} student(s) selected
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowAddStudentModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddStudents}
                  disabled={selectedStudents.length === 0}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add Students
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Schedule Modal */}
      {showScheduleModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900">Add Class Schedule</h2>
                <button
                  onClick={closeScheduleModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  value={scheduleForm.subject}
                  onChange={(e) => setScheduleForm({...scheduleForm, subject: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="e.g., Mathematics, Science"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Day of Week
                </label>
                <select
                  value={scheduleForm.dayOfWeek}
                  onChange={(e) => setScheduleForm({...scheduleForm, dayOfWeek: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="">Select day</option>
                  <option value="Monday">Monday</option>
                  <option value="Tuesday">Tuesday</option>
                  <option value="Wednesday">Wednesday</option>
                  <option value="Thursday">Thursday</option>
                  <option value="Friday">Friday</option>
                  <option value="Saturday">Saturday</option>
                  <option value="Sunday">Sunday</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={scheduleForm.startTime}
                    onChange={(e) => setScheduleForm({...scheduleForm, startTime: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    End Time
                  </label>
                  <input
                    type="time"
                    value={scheduleForm.endTime}
                    onChange={(e) => setScheduleForm({...scheduleForm, endTime: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Classroom
                </label>
                <input
                  type="text"
                  value={scheduleForm.classroom}
                  onChange={(e) => setScheduleForm({...scheduleForm, classroom: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="e.g., Room 101, Lab A"
                />
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
              <button
                onClick={closeScheduleModal}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAddSchedule}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                Add Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const ClassCard = ({ classData, onSelect, isSelected }) => (
  <div 
    onClick={onSelect}
    className={`p-4 border-2 rounded-xl cursor-pointer transition-all hover:shadow-lg ${
      isSelected 
        ? 'border-purple-600 bg-purple-50' 
        : 'border-gray-200 bg-white hover:border-purple-300'
    }`}
  >
    <div className="flex items-start justify-between mb-2">
      <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
        <GraduationCap className="text-purple-600" size={20} />
      </div>
      {isSelected && (
        <span className="px-2 py-1 bg-purple-600 text-white text-xs rounded-full">Selected</span>
      )}
    </div>
    <h3 className="font-semibold text-gray-900 mb-1">{classData.grade} - {classData.section}</h3>
    <p className="text-sm text-gray-600 mb-2">{classData.className}</p>
    <div className="flex items-center justify-between text-xs text-gray-500">
      <span className="flex items-center gap-1">
        <BookOpen size={12} />
        {classData.courseName}
      </span>
      <span className="flex items-center gap-1">
        <Users size={12} />
        {classData.currentStudents}/{classData.maxStudents}
      </span>
    </div>
  </div>
);

const StudentRow = ({ student, isEnrolled, onRemove }) => (
  <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
        <Users className="text-gray-600" size={16} />
      </div>
      <div>
        <p className="font-medium text-gray-900">{student.name}</p>
        <p className="text-sm text-gray-500">{student.email}</p>
      </div>
    </div>
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-500">{student.course || 'No course'}</span>
      {isEnrolled && (
        <button
          onClick={onRemove}
          className="p-1 text-red-600 hover:text-red-800 hover:bg-red-50 rounded"
          title="Remove from class"
        >
          <UserMinus size={16} />
        </button>
      )}
    </div>
  </div>
);

const StatCard = ({ title, value, color }) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    purple: 'bg-purple-500'
  };

  return (
    <div className="bg-white rounded-xl p-4 shadow-md">
      <div className="flex items-center">
        <div className={`${colorClasses[color]} p-2 rounded-lg`}>
          <Users className="text-white" size={20} />
        </div>
        <div className="ml-3">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-xl font-bold text-gray-900">{value}</p>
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

export default TeacherClassManagement;
