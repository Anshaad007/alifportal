import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Calendar, 
  Clock, 
  Plus, 
  Edit2, 
  Trash2, 
  User, 
  MapPin,
  BookOpen,
  Save,
  X,
  AlertCircle
} from 'lucide-react';

const TeacherSchedule = () => {
  const { currentUser } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [teacherClasses, setTeacherClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [formData, setFormData] = useState({
    classId: '',
    dayOfWeek: '',
    startTime: '',
    endTime: '',
    classroom: '',
    maxStudents: 30
  });

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  useEffect(() => {
    fetchSchedules();
    fetchTeacherClasses();
  }, []);

  const fetchTeacherClasses = async () => {
    try {
      // Fetch classes assigned to this teacher
      const classesQuery = query(
        collection(db, 'classes'),
        where('teacherId', '==', currentUser.uid)
      );
      const classesSnap = await getDocs(classesQuery);
      const classesData = classesSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setTeacherClasses(classesData);
    } catch (error) {
      console.error('Error fetching teacher classes:', error);
    }
  };

  const fetchSchedules = async () => {
    try {
      console.log('Teacher Schedule - Fetching schedules for teacher:', currentUser.uid);
      const schedulesQuery = query(
        collection(db, 'schedules'),
        where('teacherId', '==', currentUser.uid)
      );
      const schedulesSnap = await getDocs(schedulesQuery);
      const schedulesData = schedulesSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      console.log('Teacher Schedule - Fetched schedules:', schedulesData);
      setSchedules(schedulesData);
    } catch (error) {
      console.error('Error fetching schedules:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const selectedClass = teacherClasses.find(cls => cls.id === formData.classId);
      
      const scheduleData = {
        ...formData,
        className: selectedClass ? `${selectedClass.grade} - ${selectedClass.section}` : '',
        grade: selectedClass?.grade || '',
        section: selectedClass?.section || '',
        classId: formData.classId,
        teacherId: currentUser.uid,
        teacherName: 'Current Teacher', // You might want to fetch this from user profile
        enrolledStudents: 0,
        status: 'active',
        createdAt: new Date()
      };

      if (editingSchedule) {
        await updateDoc(doc(db, 'schedules', editingSchedule.id), scheduleData);
      } else {
        await addDoc(collection(db, 'schedules'), scheduleData);
      }

      setShowModal(false);
      setEditingSchedule(null);
      resetForm();
      fetchSchedules();
    } catch (error) {
      console.error('Error saving schedule:', error);
    }
  };

  const handleEdit = (schedule) => {
    setEditingSchedule(schedule);
    setFormData({
      classId: schedule.classId || '',
      dayOfWeek: schedule.dayOfWeek || '',
      startTime: schedule.startTime || '',
      endTime: schedule.endTime || '',
      classroom: schedule.classroom || '',
      maxStudents: schedule.maxStudents || 30
    });
    setShowModal(true);
  };

  const handleDelete = async (scheduleId) => {
    if (window.confirm('Are you sure you want to delete this schedule?')) {
      try {
        await deleteDoc(doc(db, 'schedules', scheduleId));
        fetchSchedules();
      } catch (error) {
        console.error('Error deleting schedule:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      classId: '',
      dayOfWeek: '',
      startTime: '',
      endTime: '',
      classroom: '',
      maxStudents: 30
    });
  };

  const getTimeColor = (time) => {
    const hour = parseInt(time.split(':')[0]);
    if (hour < 12) return 'text-green-600';
    if (hour < 17) return 'text-blue-600';
    return 'text-orange-600';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-16 h-16 border-4 border-islamic-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Check if teacher has any classes assigned
  if (teacherClasses.length === 0) {
    return (
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Class Schedule</h1>
            <p className="text-gray-600 mt-1">Manage your weekly class schedule</p>
          </div>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-yellow-600 mb-4" />
          <h3 className="text-lg font-medium text-yellow-800 mb-2">No Classes Assigned</h3>
          <p className="text-yellow-700">You need to be assigned to classes before you can create schedules. Please contact the administrator.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Class Schedule</h1>
          <p className="text-gray-600 mt-1">Manage your weekly class schedule</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-islamic-600 text-white px-4 py-2 rounded-lg hover:bg-islamic-700 transition-colors"
        >
          <Plus size={20} />
          Add Schedule
        </button>
      </div>

      {/* Schedule Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
        {daysOfWeek.map(day => (
          <div key={day} className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="p-4 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900 text-center">{day}</h3>
            </div>
            <div className="p-2 space-y-2 min-h-[200px]">
              {schedules
                .filter(schedule => schedule.dayOfWeek === day)
                .sort((a, b) => a.startTime.localeCompare(b.startTime))
                .map(schedule => (
                  <div
                    key={schedule.id}
                    className="bg-gradient-to-r from-islamic-50 to-purple-50 p-3 rounded-lg border border-islamic-200 hover:shadow-md transition-shadow"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-medium text-gray-900 text-sm">{schedule.className}</h4>
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleEdit(schedule)}
                          className="text-blue-600 hover:text-blue-700"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(schedule.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1 text-xs text-gray-600">
                        <Clock size={12} className={getTimeColor(schedule.startTime)} />
                        <span>{schedule.startTime} - {schedule.endTime}</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-gray-600">
                        <MapPin size={12} />
                        <span>{schedule.classroom}</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-gray-600">
                        <User size={12} />
                        <span>{schedule.enrolledStudents || 0}/{schedule.maxStudents}</span>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingSchedule ? 'Edit Schedule' : 'Add New Schedule'}
              </h2>
              <button
                onClick={() => {
                  setShowModal(false);
                  setEditingSchedule(null);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Select Class
                </label>
                <select
                  required
                  value={formData.classId}
                  onChange={(e) => setFormData({ ...formData, classId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
                >
                  <option value="">Select a Class</option>
                  {teacherClasses.map(cls => (
                    <option key={cls.id} value={cls.id}>
                      {cls.grade} - {cls.section}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Day of Week
                </label>
                <select
                  required
                  value={formData.dayOfWeek}
                  onChange={(e) => setFormData({ ...formData, dayOfWeek: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
                >
                  <option value="">Select a day</option>
                  {daysOfWeek.map(day => (
                    <option key={day} value={day}>{day}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    required
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    End Time
                  </label>
                  <input
                    type="time"
                    required
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Classroom
                </label>
                <input
                  type="text"
                  required
                  value={formData.classroom}
                  onChange={(e) => setFormData({ ...formData, classroom: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
                  placeholder="e.g., Room 101"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Max Students
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.maxStudents}
                  onChange={(e) => setFormData({ ...formData, maxStudents: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingSchedule(null);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-islamic-600 text-white px-4 py-2 rounded-lg hover:bg-islamic-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Save size={18} />
                  {editingSchedule ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherSchedule;
