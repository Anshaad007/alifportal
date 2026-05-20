import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, deleteDoc, addDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { Calendar, Plus, Search, Edit, Trash2, Eye, Clock, Users, BookOpen, Filter, Download, MapPin } from 'lucide-react';

const ScheduleManagement = () => {
  const [schedules, setSchedules] = useState([]);
  const [filteredSchedules, setFilteredSchedules] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDay, setSelectedDay] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'calendar'
  const [formData, setFormData] = useState({
    className: '',
    grade: '',
    section: '',
    teacherId: '',
    dayOfWeek: '',
    startTime: '',
    endTime: '',
    classroom: '',
    maxStudents: '',
    status: 'active'
  });

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const timeSlots = [
    '08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
    '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM'
  ];

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterSchedules();
  }, [searchTerm, selectedDay, schedules]);

  const fetchData = async () => {
    try {
      // Fetch schedules
      const scheduleSnap = await getDocs(collection(db, 'schedules'));
      const schedulesData = scheduleSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setSchedules(schedulesData);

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

  const filterSchedules = () => {
    let filtered = schedules;

    if (searchTerm) {
      filtered = filtered.filter(schedule => 
        schedule.className?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        schedule.teacherName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        schedule.classroom?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedDay) {
      filtered = filtered.filter(schedule => schedule.dayOfWeek === selectedDay);
    }

    setFilteredSchedules(filtered);
  };

  const handleAddSchedule = async (e) => {
    e.preventDefault();
    try {
      const teacher = teachers.find(t => t.id === formData.teacherId);
      
      const newSchedule = {
        className: formData.grade + ' - ' + formData.section,
        grade: formData.grade,
        section: formData.section,
        teacherName: teacher?.name || 'Not Assigned',
        teacherId: formData.teacherId,
        dayOfWeek: formData.dayOfWeek,
        startTime: formData.startTime,
        endTime: formData.endTime,
        classroom: formData.classroom,
        maxStudents: parseInt(formData.maxStudents) || 30,
        enrolledStudents: 0,
        status: formData.status,
        createdAt: new Date()
      };
      
      await addDoc(collection(db, 'schedules'), newSchedule);
      setShowAddModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error adding schedule:', error);
    }
  };

  const handleUpdateSchedule = async (e) => {
    e.preventDefault();
    try {
      const teacher = teachers.find(t => t.id === formData.teacherId);
      
      const scheduleRef = doc(db, 'schedules', selectedSchedule.id);
      const updateData = {
        className: formData.grade + ' - ' + formData.section,
        grade: formData.grade,
        section: formData.section,
        teacherName: teacher?.name || 'Not Assigned',
        teacherId: formData.teacherId,
        dayOfWeek: formData.dayOfWeek,
        startTime: formData.startTime,
        endTime: formData.endTime,
        classroom: formData.classroom,
        maxStudents: parseInt(formData.maxStudents) || 30,
        status: formData.status
      };
      await updateDoc(scheduleRef, updateData);
      setShowEditModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error updating schedule:', error);
    }
  };

  const handleDeleteSchedule = async (scheduleId) => {
    if (window.confirm('Are you sure you want to delete this schedule?')) {
      try {
        await deleteDoc(doc(db, 'schedules', scheduleId));
        fetchData();
      } catch (error) {
        console.error('Error deleting schedule:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      className: '',
      grade: '',
      section: '',
      teacherId: '',
      dayOfWeek: '',
      startTime: '',
      endTime: '',
      classroom: '',
      maxStudents: '',
      status: 'active'
    });
    setSelectedSchedule(null);
  };

  const openEditModal = (schedule) => {
    setSelectedSchedule(schedule);
    setFormData({
      className: schedule.className || '',
      grade: schedule.grade || '',
      section: schedule.section || '',
      teacherId: schedule.teacherId || '',
      dayOfWeek: schedule.dayOfWeek || '',
      startTime: schedule.startTime || '',
      endTime: schedule.endTime || '',
      classroom: schedule.classroom || '',
      maxStudents: schedule.maxStudents?.toString() || '',
      status: schedule.status || 'active'
    });
    setShowEditModal(true);
  };

  const openViewModal = (schedule) => {
    setSelectedSchedule(schedule);
    setShowViewModal(true);
  };

  const getTeacherName = (teacherId) => {
    const teacher = teachers.find(t => t.id === teacherId);
    return teacher?.name || 'Not Assigned';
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
            <h1 className="text-2xl font-bold mb-2">Class Schedule Management</h1>
            <p className="text-islamic-100">Manage class timetables and teacher assignments</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-white text-islamic-600 px-4 py-2 rounded-lg font-semibold hover:bg-islamic-50 transition-colors flex items-center gap-2"
          >
            <Plus size={20} />
            Add Schedule
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard title="Total Classes" value={schedules.length} color="blue" />
        <StatCard title="Active Classes" value={schedules.filter(s => s.status === 'active').length} color="green" />
        <StatCard title="Teachers Assigned" value={teachers.length} color="purple" />
        <StatCard title="Classrooms Used" value={new Set(schedules.map(s => s.classroom)).size} color="orange" />
      </div>

      {/* View Toggle and Filters */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('list')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                viewMode === 'list' 
                  ? 'bg-islamic-600 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              List View
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                viewMode === 'calendar' 
                  ? 'bg-islamic-600 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Calendar View
            </button>
          </div>
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by course, teacher, or classroom..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
            />
          </div>
          <select
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="">All Days</option>
            {daysOfWeek.map(day => (
              <option key={day} value={day}>{day}</option>
            ))}
          </select>
          <button className="px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2">
            <Download size={20} />
            Export
          </button>
        </div>
      </div>

      {/* Content based on view mode */}
      {viewMode === 'list' ? (
        <ScheduleListView 
          schedules={filteredSchedules}
          teachers={teachers}
          onEdit={openEditModal}
          onView={openViewModal}
          onDelete={handleDeleteSchedule}
        />
      ) : (
        <CalendarView 
          schedules={filteredSchedules}
          teachers={teachers}
          onEdit={openEditModal}
          onView={openViewModal}
        />
      )}

      {/* Add Schedule Modal */}
      {showAddModal && (
        <Modal title="Add New Schedule" onClose={() => setShowAddModal(false)}>
          <ScheduleForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleAddSchedule}
            onCancel={() => setShowAddModal(false)}
            teachers={teachers}
            isEdit={false}
          />
        </Modal>
      )}

      {/* Edit Schedule Modal */}
      {showEditModal && (
        <Modal title="Edit Schedule" onClose={() => setShowEditModal(false)}>
          <ScheduleForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleUpdateSchedule}
            onCancel={() => setShowEditModal(false)}
            teachers={teachers}
            isEdit={true}
          />
        </Modal>
      )}

      {/* View Schedule Modal */}
      {showViewModal && selectedSchedule && (
        <Modal title="Schedule Details" onClose={() => setShowViewModal(false)}>
          <ScheduleDetails schedule={selectedSchedule} teachers={teachers} />
        </Modal>
      )}
    </div>
  );
};

const ScheduleListView = ({ schedules, teachers, onEdit, onView, onDelete }) => (
  <div className="bg-white rounded-xl shadow-md overflow-hidden">
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Class</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Teacher</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Schedule</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Classroom</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Students</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {schedules.map((schedule) => (
            <tr key={schedule.id} className="hover:bg-gray-50">
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-islamic-100 rounded-lg flex items-center justify-center">
                    <BookOpen className="text-islamic-600" size={20} />
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-900">{schedule.className}</div>
                  </div>
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {schedule.teacherName}
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="text-sm text-gray-900">{schedule.dayOfWeek}</div>
                <div className="text-sm text-gray-500">{schedule.startTime} - {schedule.endTime}</div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                <div className="flex items-center">
                  <MapPin className="text-gray-400 mr-1" size={16} />
                  {schedule.classroom}
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center text-sm text-gray-900">
                  <Users size={16} className="mr-1" />
                  {schedule.enrolledStudents || 0}/{schedule.maxStudents || 30}
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                  schedule.status === 'active' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {schedule.status || 'active'}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onView(schedule)}
                    className="text-islamic-600 hover:text-islamic-900"
                    title="View"
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    onClick={() => onEdit(schedule)}
                    className="text-blue-600 hover:text-blue-900"
                    title="Edit"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    onClick={() => onDelete(schedule.id)}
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
      {schedules.length === 0 && (
        <div className="text-center py-12">
          <Calendar className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No schedules found</h3>
          <p className="mt-1 text-sm text-gray-500">Try adjusting your search or add a new schedule</p>
        </div>
      )}
    </div>
  </div>
);

const CalendarView = ({ schedules, teachers, onEdit, onView }) => {
  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const timeSlots = [
    '08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
    '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM'
  ];

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px]">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">Time</th>
              {daysOfWeek.map(day => (
                <th key={day} className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {day.slice(0, 3)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {timeSlots.map(time => (
              <tr key={time}>
                <td className="px-4 py-3 text-sm font-medium text-gray-900 border-r border-gray-200">
                  {time}
                </td>
                {daysOfWeek.map(day => {
                  const schedule = schedules.find(s => 
                    s.dayOfWeek === day && 
                    s.startTime === time
                  );
                  return (
                    <td key={day} className="px-2 py-2 border-r border-gray-200 align-top h-20">
                      {schedule && (
                        <div 
                          className="bg-islamic-100 border border-islamic-300 rounded-lg p-2 h-full cursor-pointer hover:bg-islamic-200 transition-colors"
                          onClick={() => onView(schedule)}
                        >
                          <div className="text-xs font-semibold text-islamic-800 truncate">
                            {schedule.className}
                          </div>
                          <div className="text-xs text-islamic-600 truncate">
                            {schedule.teacherName}
                          </div>
                          <div className="text-xs text-islamic-600 truncate">
                            {schedule.classroom}
                          </div>
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
          <Calendar className="text-white" size={24} />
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

const ScheduleForm = ({ formData, setFormData, onSubmit, onCancel, teachers, isEdit = false }) => {
  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const timeSlots = [
    '08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
    '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM'
  ];
  const grades = ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'];
  const sections = ['A', 'B', 'C', 'D'];

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
          <label className="block text-sm font-medium text-gray-700 mb-1">Day of Week</label>
          <select
            required
            value={formData.dayOfWeek}
            onChange={(e) => setFormData({...formData, dayOfWeek: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="">Select Day</option>
            {daysOfWeek.map(day => (
              <option key={day} value={day}>{day}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
          <select
            required
            value={formData.startTime}
            onChange={(e) => setFormData({...formData, startTime: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="">Select Time</option>
            {timeSlots.map(time => (
              <option key={time} value={time}>{time}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
          <select
            required
            value={formData.endTime}
            onChange={(e) => setFormData({...formData, endTime: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="">Select Time</option>
            {timeSlots.map(time => (
              <option key={time} value={time}>{time}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Classroom</label>
          <input
            type="text"
            required
            value={formData.classroom}
            onChange={(e) => setFormData({...formData, classroom: e.target.value})}
            placeholder="e.g., Room 101, Hall A"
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
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select
            value={formData.status}
            onChange={(e) => setFormData({...formData, status: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="active">Active</option>
            <option value="cancelled">Cancelled</option>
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
          {isEdit ? 'Update Schedule' : 'Save Schedule'}
        </button>
      </div>
    </form>
  );
};

const ScheduleDetails = ({ schedule, teachers }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-4 pb-4 border-b border-gray-200">
      <div className="w-16 h-16 bg-islamic-100 rounded-lg flex items-center justify-center">
        <Calendar className="text-islamic-600" size={32} />
      </div>
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{schedule.grade} - {schedule.section}</h3>
        <p className="text-sm text-gray-500">Schedule ID: {schedule.id.slice(-6)}</p>
      </div>
    </div>
    
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <p className="text-sm font-medium text-gray-500">Teacher</p>
        <p className="text-sm text-gray-900">{schedule.teacherName}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Day & Time</p>
        <p className="text-sm text-gray-900">{schedule.dayOfWeek}, {schedule.startTime} - {schedule.endTime}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Classroom</p>
        <p className="text-sm text-gray-900">{schedule.classroom}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Students</p>
        <p className="text-sm text-gray-900">{schedule.enrolledStudents || 0}/{schedule.maxStudents || 30}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Status</p>
        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
          schedule.status === 'active' 
            ? 'bg-green-100 text-green-800' 
            : 'bg-red-100 text-red-800'
        }`}>
          {schedule.status || 'active'}
        </span>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Created</p>
        <p className="text-sm text-gray-900">{schedule.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}</p>
      </div>
    </div>
  </div>
);

export default ScheduleManagement;
