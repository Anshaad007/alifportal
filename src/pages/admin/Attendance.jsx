import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, deleteDoc, addDoc, updateDoc, query, where } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { Calendar, Plus, Search, Edit, Trash2, Eye, Users, Clock, CheckCircle, XCircle, Filter, Download, AlertCircle } from 'lucide-react';

const TeacherAttendanceManagement = () => {
  const [attendance, setAttendance] = useState([]);
  const [filteredAttendance, setFilteredAttendance] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showTeacherDetailsModal, setShowTeacherDetailsModal] = useState(false);
  const [selectedAttendance, setSelectedAttendance] = useState(null);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [teacherAttendanceSummary, setTeacherAttendanceSummary] = useState({});
  const [formData, setFormData] = useState({
    teacherId: '',
    date: selectedDate,
    status: 'present',
    checkInTime: '',
    checkOutTime: '',
    lateReason: '',
    leaveType: '',
    notes: ''
  });

  const attendanceStatuses = [
    { value: 'present', label: 'Present', color: 'bg-green-100 text-green-800' },
    { value: 'late', label: 'Late', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'half_day', label: 'Half Day', color: 'bg-orange-100 text-orange-800' },
    { value: 'leave', label: 'Leave', color: 'bg-blue-100 text-blue-800' },
    { value: 'absent', label: 'Absent', color: 'bg-red-100 text-red-800' }
  ];

  const leaveTypes = [
    { value: 'sick', label: 'Sick Leave' },
    { value: 'casual', label: 'Casual Leave' },
    { value: 'emergency', label: 'Emergency Leave' },
    { value: 'vacation', label: 'Vacation' }
  ];

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterAttendance();
  }, [searchTerm, selectedDate, selectedMonth, attendance]);

  const fetchData = async () => {
    try {
      // Fetch teachers
      const userSnap = await getDocs(collection(db, 'user'));
      const teachersData = userSnap.docs
        .filter(doc => doc.data().role === 'teacher')
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
      setTeachers(teachersData);

      // Fetch teacher attendance
      const attendanceSnap = await getDocs(collection(db, 'teacher_attendance'));
      const attendanceData = attendanceSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setAttendance(attendanceData);

      // Calculate attendance summary for each teacher
      calculateAttendanceSummary(teachersData, attendanceData);

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateAttendanceSummary = (teachersList, attendanceList) => {
    const summary = {};
    
    teachersList.forEach(teacher => {
      const teacherAttendance = attendanceList.filter(a => a.teacherId === teacher.id);
      const present = teacherAttendance.filter(a => a.status === 'present').length;
      const late = teacherAttendance.filter(a => a.status === 'late').length;
      const halfDay = teacherAttendance.filter(a => a.status === 'half_day').length;
      const leave = teacherAttendance.filter(a => a.status === 'leave').length;
      const absent = teacherAttendance.filter(a => a.status === 'absent').length;
      const total = teacherAttendance.length;
      
      summary[teacher.id] = {
        total,
        present,
        late,
        halfDay,
        leave,
        absent,
        attendanceRate: total > 0 ? Math.round((present / total) * 100) : 0
      };
    });
    
    setTeacherAttendanceSummary(summary);
  };

  const filterAttendance = () => {
    let filtered = attendance;

    if (searchTerm) {
      filtered = filtered.filter(record => {
        const teacher = teachers.find(t => t.id === record.teacherId);
        return (
          teacher?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          record.status?.toLowerCase().includes(searchTerm.toLowerCase())
        );
      });
    }

    if (selectedDate) {
      filtered = filtered.filter(record => record.date === selectedDate);
    }

    if (selectedMonth) {
      filtered = filtered.filter(record => {
        const recordDate = new Date(record.date);
        const recordMonth = recordDate.toISOString().slice(0, 7);
        return recordMonth === selectedMonth;
      });
    }

    setFilteredAttendance(filtered);
  };

  const handleAddAttendance = async (e) => {
    e.preventDefault();
    try {
      const newAttendance = {
        ...formData,
        date: selectedDate,
        timestamp: new Date(),
        markedBy: 'admin'
      };
      
      await addDoc(collection(db, 'teacher_attendance'), newAttendance);
      setShowAddModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error adding attendance:', error);
    }
  };

  const handleUpdateAttendance = async (e) => {
    e.preventDefault();
    try {
      const attendanceRef = doc(db, 'teacher_attendance', selectedAttendance.id);
      await updateDoc(attendanceRef, formData);
      setShowEditModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error updating attendance:', error);
    }
  };

  const handleDeleteAttendance = async (attendanceId) => {
    if (window.confirm('Are you sure you want to delete this attendance record?')) {
      try {
        await deleteDoc(doc(db, 'teacher_attendance', attendanceId));
        fetchData();
      } catch (error) {
        console.error('Error deleting attendance:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      teacherId: '',
      date: selectedDate,
      status: 'present',
      checkInTime: '',
      checkOutTime: '',
      lateReason: '',
      leaveType: '',
      notes: ''
    });
    setSelectedAttendance(null);
  };

  const openEditModal = (record) => {
    setSelectedAttendance(record);
    setFormData({
      teacherId: record.teacherId || '',
      date: record.date || selectedDate,
      status: record.status || 'present',
      checkInTime: record.checkInTime || '',
      checkOutTime: record.checkOutTime || '',
      lateReason: record.lateReason || '',
      leaveType: record.leaveType || '',
      notes: record.notes || ''
    });
    setShowEditModal(true);
  };

  const openViewModal = (record) => {
    setSelectedAttendance(record);
    setShowViewModal(true);
  };

  const getTeacherName = (teacherId) => {
    const teacher = teachers.find(t => t.id === teacherId);
    return teacher?.name || 'Unknown Teacher';
  };

  const getStatusColor = (status) => {
    const statusObj = attendanceStatuses.find(s => s.value === status);
    return statusObj?.color || 'bg-gray-100 text-gray-800';
  };

  const bulkMarkAttendance = async (status) => {
    if (!selectedDate) {
      alert('Please select a date first');
      return;
    }

    if (window.confirm(`Mark all teachers as ${status} for ${selectedDate}?`)) {
      try {
        const batch = teachers.map(teacher => ({
          teacherId: teacher.id,
          date: selectedDate,
          status,
          timestamp: new Date(),
          markedBy: 'admin'
        }));

        // Add all attendance records
        for (const record of batch) {
          await addDoc(collection(db, 'teacher_attendance'), record);
        }

        fetchData();
      } catch (error) {
        console.error('Error marking bulk attendance:', error);
      }
    }
  };

  const viewTeacherDetails = (teacherId) => {
    const teacher = teachers.find(t => t.id === teacherId);
    setSelectedTeacher(teacher);
    setShowTeacherDetailsModal(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-16 h-16 border-4 border-islamic-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const todayStats = {
    total: filteredAttendance.length,
    present: filteredAttendance.filter(a => a.status === 'present').length,
    absent: filteredAttendance.filter(a => a.status === 'absent').length,
    late: filteredAttendance.filter(a => a.status === 'late').length,
    leave: filteredAttendance.filter(a => a.status === 'leave').length,
    halfDay: filteredAttendance.filter(a => a.status === 'half_day').length
  };

  return (
    <div className="space-y-6 px-2 sm:px-4 pb-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-islamic-600 to-islamic-700 text-white rounded-2xl p-4 sm:p-6 shadow-lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold mb-1 sm:mb-2">Teacher Attendance Management</h1>
            <p className="text-sm sm:text-base text-islamic-100">Track teacher attendance, leaves, and lateness for salary calculation</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="w-full sm:w-auto justify-center bg-white text-islamic-600 px-4 py-2 rounded-lg font-semibold hover:bg-islamic-50 transition-colors flex items-center gap-2"
          >
            <Plus size={20} />
            Mark Attendance
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">
        <StatCard title="Total Records" value={todayStats.total} color="blue" />
        <StatCard title="Present" value={todayStats.present} color="green" />
        <StatCard title="Late" value={todayStats.late} color="orange" />
        <StatCard title="Half Day" value={todayStats.halfDay} color="yellow" />
        <StatCard title="On Leave" value={todayStats.leave} color="blue" />
        <StatCard title="Absent" value={todayStats.absent} color="red" />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-md p-4 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by teacher name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent text-sm sm:text-base"
            />
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-2.5 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent text-sm sm:text-base"
          />
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            placeholder="Filter by month"
            className="px-3 py-2.5 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent text-sm sm:text-base"
          />
          <div className="flex gap-2">
            <button
              onClick={() => bulkMarkAttendance('present')}
              className="flex-1 bg-green-600 text-white px-4 py-3 rounded-lg hover:bg-green-700 transition-colors font-medium text-sm sm:text-base"
            >
              Mark All Present
            </button>
            <button className="px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50">
              <Download size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Teacher</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Check In/Out</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Notes</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredAttendance.map((record) => (
                <tr key={record.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-islamic-100 rounded-full flex items-center justify-center">
                        <Users className="text-islamic-600" size={16} />
                      </div>
                      <div className="ml-3">
                        <div className="text-sm font-medium text-gray-900">{getTeacherName(record.teacherId)}</div>
                        <button
                          onClick={() => viewTeacherDetails(record.teacherId)}
                          className="text-xs text-islamic-600 hover:text-islamic-800"
                        >
                          View Summary
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {record.date || selectedDate}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(record.status)}`}>
                      {attendanceStatuses.find(s => s.value === record.status)?.label || record.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div>
                      {record.checkInTime && <div>In: {record.checkInTime}</div>}
                      {record.checkOutTime && <div>Out: {record.checkOutTime}</div>}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    <div className="max-w-xs">
                      {record.lateReason && <div className="text-orange-600">Late: {record.lateReason}</div>}
                      {record.leaveType && <div className="text-blue-600">Leave: {record.leaveType}</div>}
                      {record.notes && <div>{record.notes}</div>}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openViewModal(record)}
                        className="text-islamic-600 hover:text-islamic-900"
                        title="View"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => openEditModal(record)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Edit"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteAttendance(record.id)}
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
          {filteredAttendance.length === 0 && (
            <div className="text-center py-12">
              <Calendar className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No attendance records found</h3>
              <p className="mt-1 text-sm text-gray-500">Try adjusting your search or add new attendance records</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Attendance Modal */}
      {showAddModal && (
        <Modal title="Mark Teacher Attendance" onClose={() => setShowAddModal(false)}>
          <AttendanceForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleAddAttendance}
            onCancel={() => setShowAddModal(false)}
            teachers={teachers}
            attendanceStatuses={attendanceStatuses}
            leaveTypes={leaveTypes}
            selectedDate={selectedDate}
          />
        </Modal>
      )}

      {/* Edit Attendance Modal */}
      {showEditModal && (
        <Modal title="Edit Attendance" onClose={() => setShowEditModal(false)}>
          <AttendanceForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleUpdateAttendance}
            onCancel={() => setShowEditModal(false)}
            teachers={teachers}
            attendanceStatuses={attendanceStatuses}
            leaveTypes={leaveTypes}
            selectedDate={selectedDate}
            isEdit={true}
          />
        </Modal>
      )}

      {/* View Attendance Modal */}
      {showViewModal && selectedAttendance && (
        <Modal title="Attendance Details" onClose={() => setShowViewModal(false)}>
          <AttendanceDetails attendance={selectedAttendance} teacherName={getTeacherName(selectedAttendance.teacherId)} />
        </Modal>
      )}

      {/* Teacher Details Modal */}
      {showTeacherDetailsModal && selectedTeacher && (
        <Modal title={`${selectedTeacher.name} - Attendance Summary`} onClose={() => setShowTeacherDetailsModal(false)}>
          <TeacherAttendanceSummary 
            teacher={selectedTeacher} 
            summary={teacherAttendanceSummary[selectedTeacher.id] || {}}
            attendanceRecords={attendance.filter(a => a.teacherId === selectedTeacher.id)}
          />
        </Modal>
      )}
    </div>
  );
};

const StatCard = ({ title, value, color }) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    orange: 'bg-orange-500',
    yellow: 'bg-yellow-500',
    red: 'bg-red-500'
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

const AttendanceForm = ({ formData, setFormData, onSubmit, onCancel, teachers, attendanceStatuses, leaveTypes, selectedDate, isEdit = false }) => (
  <form onSubmit={onSubmit} className="space-y-4">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
        <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
        <select
          required
          value={formData.status}
          onChange={(e) => setFormData({...formData, status: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        >
          {attendanceStatuses.map(status => (
            <option key={status.value} value={status.value}>{status.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Check In Time</label>
        <input
          type="time"
          value={formData.checkInTime}
          onChange={(e) => setFormData({...formData, checkInTime: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Check Out Time</label>
        <input
          type="time"
          value={formData.checkOutTime}
          onChange={(e) => setFormData({...formData, checkOutTime: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      {(formData.status === 'late') && (
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Late Reason</label>
          <input
            type="text"
            value={formData.lateReason}
            onChange={(e) => setFormData({...formData, lateReason: e.target.value})}
            placeholder="Reason for being late"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          />
        </div>
      )}
      {(formData.status === 'leave') && (
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Leave Type</label>
          <select
            value={formData.leaveType}
            onChange={(e) => setFormData({...formData, leaveType: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="">Select Leave Type</option>
            {leaveTypes.map(type => (
              <option key={type.value} value={type.value}>{type.label}</option>
            ))}
          </select>
        </div>
      )}
      <div className="md:col-span-2">
        <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
        <textarea
          value={formData.notes}
          onChange={(e) => setFormData({...formData, notes: e.target.value})}
          placeholder="Additional notes"
          rows={3}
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
        {isEdit ? 'Update Attendance' : 'Mark Attendance'}
      </button>
    </div>
  </form>
);

const AttendanceDetails = ({ attendance, teacherName }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-4 pb-4 border-b border-gray-200">
      <div className="w-16 h-16 bg-islamic-100 rounded-lg flex items-center justify-center">
        <Users className="text-islamic-600" size={32} />
      </div>
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{teacherName}</h3>
        <p className="text-sm text-gray-500">Attendance ID: {attendance.id.slice(-6)}</p>
      </div>
    </div>
    
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <p className="text-sm font-medium text-gray-500">Date</p>
        <p className="text-sm text-gray-900">{attendance.date}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Status</p>
        <span className={`px-2 py-1 text-xs rounded-full font-medium ${
          attendance.status === 'present' ? 'bg-green-100 text-green-800' :
          attendance.status === 'late' ? 'bg-yellow-100 text-yellow-800' :
          attendance.status === 'half_day' ? 'bg-orange-100 text-orange-800' :
          attendance.status === 'leave' ? 'bg-blue-100 text-blue-800' :
          'bg-red-100 text-red-800'
        }`}>
          {attendance.status}
        </span>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Check In</p>
        <p className="text-sm text-gray-900">{attendance.checkInTime || 'Not recorded'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Check Out</p>
        <p className="text-sm text-gray-900">{attendance.checkOutTime || 'Not recorded'}</p>
      </div>
      {attendance.lateReason && (
        <div className="md:col-span-2">
          <p className="text-sm font-medium text-gray-500">Late Reason</p>
          <p className="text-sm text-gray-900">{attendance.lateReason}</p>
        </div>
      )}
      {attendance.leaveType && (
        <div className="md:col-span-2">
          <p className="text-sm font-medium text-gray-500">Leave Type</p>
          <p className="text-sm text-gray-900">{attendance.leaveType}</p>
        </div>
      )}
      {attendance.notes && (
        <div className="md:col-span-2">
          <p className="text-sm font-medium text-gray-500">Notes</p>
          <p className="text-sm text-gray-900">{attendance.notes}</p>
        </div>
      )}
    </div>
  </div>
);

const TeacherAttendanceSummary = ({ teacher, summary, attendanceRecords }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-4 pb-4 border-b border-gray-200">
      <div className="w-16 h-16 bg-islamic-100 rounded-lg flex items-center justify-center">
        <Users className="text-islamic-600" size={32} />
      </div>
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{teacher.name}</h3>
        <p className="text-sm text-gray-500">{teacher.email}</p>
      </div>
    </div>
    
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div className="text-center p-4 bg-green-50 rounded-lg">
        <p className="text-2xl font-bold text-green-600">{summary.present || 0}</p>
        <p className="text-sm text-green-800">Present</p>
      </div>
      <div className="text-center p-4 bg-yellow-50 rounded-lg">
        <p className="text-2xl font-bold text-yellow-600">{summary.late || 0}</p>
        <p className="text-sm text-yellow-800">Late</p>
      </div>
      <div className="text-center p-4 bg-blue-50 rounded-lg">
        <p className="text-2xl font-bold text-blue-600">{summary.leave || 0}</p>
        <p className="text-sm text-blue-800">On Leave</p>
      </div>
      <div className="text-center p-4 bg-red-50 rounded-lg">
        <p className="text-2xl font-bold text-red-600">{summary.absent || 0}</p>
        <p className="text-sm text-red-800">Absent</p>
      </div>
    </div>

    <div className="bg-gray-50 p-4 rounded-lg">
      <div className="flex justify-between items-center">
        <span className="text-lg font-semibold text-gray-900">Attendance Rate</span>
        <span className="text-2xl font-bold text-islamic-600">{summary.attendanceRate || 0}%</span>
      </div>
    </div>

    <div>
      <h4 className="font-semibold text-gray-900 mb-3">Recent Attendance</h4>
      <div className="space-y-2 max-h-60 overflow-y-auto">
        {attendanceRecords.slice(-10).reverse().map((record) => (
          <div key={record.id} className="flex items-center justify-between p-3 bg-white border rounded-lg">
            <div>
              <p className="font-medium text-gray-900">{record.date}</p>
              <p className="text-sm text-gray-500">
                {record.checkInTime && `In: ${record.checkInTime}`}
                {record.checkOutTime && ` • Out: ${record.checkOutTime}`}
              </p>
            </div>
            <span className={`px-2 py-1 text-xs rounded-full font-medium ${
              record.status === 'present' ? 'bg-green-100 text-green-800' :
              record.status === 'late' ? 'bg-yellow-100 text-yellow-800' :
              record.status === 'half_day' ? 'bg-orange-100 text-orange-800' :
              record.status === 'leave' ? 'bg-blue-100 text-blue-800' :
              'bg-red-100 text-red-800'
            }`}>
              {record.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export default TeacherAttendanceManagement;
