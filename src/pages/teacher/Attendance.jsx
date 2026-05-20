import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, addDoc, updateDoc, query, where, orderBy, getDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { Calendar, CheckCircle, XCircle, Clock, Users, Search, Filter, Download, AlertCircle, CheckSquare, Square, UserCheck, User } from 'lucide-react';

const TeacherAttendance = () => {
  const [todayClasses, setTodayClasses] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [showSelfAttendanceModal, setShowSelfAttendanceModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [attendanceData, setAttendanceData] = useState({});
  const [saving, setSaving] = useState(false);
  const [teacherSelfAttendance, setTeacherSelfAttendance] = useState(null);
  const [selfAttendanceData, setSelfAttendanceData] = useState({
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
    fetchTeacherData();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      fetchAttendanceForClass();
    }
  }, [selectedClass, selectedDate]);

  useEffect(() => {
    fetchTeacherSelfAttendance();
  }, [selectedDate]);

  const fetchTeacherSelfAttendance = async () => {
    try {
      // Get current teacher ID from auth context
      const currentTeacherId = currentUser?.uid || 'teacher1';
      
      const attendanceQuery = query(
        collection(db, 'teacher_attendance'),
        where('teacherId', '==', currentTeacherId),
        where('date', '==', selectedDate),
        orderBy('timestamp', 'desc')
      );
      const attendanceSnap = await getDocs(attendanceQuery);
      
      if (!attendanceSnap.empty) {
        setTeacherSelfAttendance({
          id: attendanceSnap.docs[0].id,
          ...attendanceSnap.docs[0].data()
        });
        setSelfAttendanceData({
          status: attendanceSnap.docs[0].data().status || 'present',
          checkInTime: attendanceSnap.docs[0].data().checkInTime || '',
          checkOutTime: attendanceSnap.docs[0].data().checkOutTime || '',
          lateReason: attendanceSnap.docs[0].data().lateReason || '',
          leaveType: attendanceSnap.docs[0].data().leaveType || '',
          notes: attendanceSnap.docs[0].data().notes || ''
        });
      } else {
        setTeacherSelfAttendance(null);
        setSelfAttendanceData({
          status: 'present',
          checkInTime: '',
          checkOutTime: '',
          lateReason: '',
          leaveType: '',
          notes: ''
        });
      }
    } catch (error) {
      console.error('Error fetching teacher self attendance:', error);
    }
  };

  const fetchTeacherData = async () => {
    try {
      // Get teacher's assigned classes from schedules collection
      const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
      const todayClassesQuery = query(
        collection(db, 'classes'),
        where('teacherId', '==', currentUser?.uid || 'teacher1'),
        where('dayOfWeek', '==', today)
      );
      const todayClassesSnap = await getDocs(todayClassesQuery);
      const todayClassesList = todayClassesSnap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      }));
      setTodayClasses(todayClassesList);

      // Get all students
      const userSnap = await getDocs(collection(db, 'user'));
      const studentsData = userSnap.docs
        .filter(doc => doc.data().role === 'student')
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
      setStudents(studentsData);

    } catch (error) {
      console.error('Error fetching teacher data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendanceForClass = async () => {
    if (!selectedClass) return;

    try {
      const attendanceQuery = query(
        collection(db, 'attendance'),
        where('courseId', '==', selectedClass.id),
        where('date', '==', selectedDate),
        orderBy('timestamp', 'desc')
      );
      const attendanceSnap = await getDocs(attendanceQuery);
      const records = attendanceSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setAttendanceRecords(records);

      // Initialize attendance data
      const initialAttendance = {};
      students.forEach(student => {
        const existingRecord = records.find(r => r.studentId === student.id);
        initialAttendance[student.id] = existingRecord?.status || 'present';
      });
      setAttendanceData(initialAttendance);

    } catch (error) {
      console.error('Error fetching attendance:', error);
    }
  };

  const handleSaveSelfAttendance = async () => {
    setSaving(true);
    try {
      // Get current teacher ID from auth context
      const currentTeacherId = currentUser?.uid || 'teacher1';
      
      if (teacherSelfAttendance) {
        // Update existing record
        const attendanceRef = doc(db, 'teacher_attendance', teacherSelfAttendance.id);
        await updateDoc(attendanceRef, {
          ...selfAttendanceData,
          updatedAt: new Date(),
          markedBy: 'teacher' // Indicates self-marked
        });
      } else {
        // Create new record
        await addDoc(collection(db, 'teacher_attendance'), {
          teacherId: currentTeacherId,
          date: selectedDate,
          ...selfAttendanceData,
          timestamp: new Date(),
          markedBy: 'teacher' // Indicates self-marked
        });
      }
      
      alert('Your attendance has been marked successfully!');
      fetchTeacherSelfAttendance();
    } catch (error) {
      console.error('Error saving teacher attendance:', error);
      alert('Error saving attendance. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleAttendanceChange = (studentId, status) => {
    setAttendanceData(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const handleBulkAttendance = (status) => {
    const updatedAttendance = {};
    students.forEach(student => {
      updatedAttendance[student.id] = status;
    });
    setAttendanceData(updatedAttendance);
  };

  const handleSaveAttendance = async () => {
    if (!selectedClass) return;

    setSaving(true);
    try {
      const batch = Object.entries(attendanceData).map(([studentId, status]) => {
        const existingRecord = attendanceRecords.find(r => r.studentId === studentId);
        
        if (existingRecord) {
          // Update existing record
          return updateDoc(doc(db, 'attendance', existingRecord.id), { 
            status,
            updatedAt: new Date()
          });
        } else {
          // Create new record
          return addDoc(collection(db, 'attendance'), {
            studentId,
            courseId: selectedClass.id,
            courseName: selectedClass.courseName,
            teacherId: selectedClass.teacherId,
            date: selectedDate,
            status,
            timestamp: new Date()
          });
        }
      });

      await Promise.all(batch);
      alert('Attendance saved successfully!');
      fetchAttendanceForClass();
    } catch (error) {
      console.error('Error saving attendance:', error);
      alert('Error saving attendance. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const getStudentName = (studentId) => {
    const student = students.find(s => s.id === studentId);
    return student?.name || 'Unknown Student';
  };

  const getStudentEmail = (studentId) => {
    const student = students.find(s => s.id === studentId);
    return student?.email || '';
  };

  const getAttendanceStats = () => {
    const total = Object.keys(attendanceData).length;
    const present = Object.values(attendanceData).filter(status => status === 'present').length;
    const absent = Object.values(attendanceData).filter(status => status === 'absent').length;
    const late = Object.values(attendanceData).filter(status => status === 'late').length;
    
    return { total, present, absent, late };
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'present': return 'bg-green-100 text-green-800';
      case 'absent': return 'bg-red-100 text-red-800';
      case 'late': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'present': return <CheckCircle size={16} />;
      case 'absent': return <XCircle size={16} />;
      case 'late': return <Clock size={16} />;
      default: return <AlertCircle size={16} />;
    }
  };

  const stats = getAttendanceStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 px-2 sm:px-4 pb-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-2xl p-4 sm:p-6 shadow-lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold mb-1 sm:mb-2">Attendance Management</h1>
            <p className="text-sm sm:text-base text-purple-100">Mark your attendance and manage student attendance</p>
          </div>
          <div className="flex items-center gap-2">
            <UserCheck size={20} />
            <span className="font-medium">Teacher Portal</span>
          </div>
        </div>
      </div>

      {/* Teacher Self Attendance Section */}
      <div className="bg-white rounded-xl shadow-md p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <User size={20} />
            My Attendance - {new Date().toLocaleDateString('en-US', { weekday: 'long' })}
          </h2>
          <button
            onClick={() => setShowSelfAttendanceModal(true)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              teacherSelfAttendance 
                ? 'bg-blue-600 text-white hover:bg-blue-700' 
                : 'bg-orange-600 text-white hover:bg-orange-700'
            }`}
          >
            {teacherSelfAttendance ? 'Update Attendance' : 'Mark Attendance'}
          </button>
        </div>
        
        {teacherSelfAttendance ? (
          <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                teacherSelfAttendance.status === 'present' ? 'bg-green-100' :
                teacherSelfAttendance.status === 'late' ? 'bg-yellow-100' :
                teacherSelfAttendance.status === 'leave' ? 'bg-blue-100' :
                'bg-red-100'
              }`}>
                {teacherSelfAttendance.status === 'present' ? <CheckCircle size={20} className="text-green-600" /> :
                 teacherSelfAttendance.status === 'late' ? <Clock size={20} className="text-yellow-600" /> :
                 teacherSelfAttendance.status === 'leave' ? <AlertCircle size={20} className="text-blue-600" /> :
                 <XCircle size={20} className="text-red-600" />}
              </div>
              <div>
                <p className="font-medium text-gray-900">
                  Status: <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(teacherSelfAttendance.status)}`}>
                    {teacherSelfAttendance.status.charAt(0).toUpperCase() + teacherSelfAttendance.status.slice(1)}
                  </span>
                </p>
                <p className="text-sm text-gray-600">
                  {teacherSelfAttendance.checkInTime && `Check In: ${teacherSelfAttendance.checkInTime}`}
                  {teacherSelfAttendance.checkOutTime && ` • Check Out: ${teacherSelfAttendance.checkOutTime}`}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-green-600 font-medium">✓ Marked</p>
              <p className="text-xs text-gray-500">Self-marked</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between p-4 bg-orange-50 border border-orange-200 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                <AlertCircle size={20} className="text-orange-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">Attendance Not Marked</p>
                <p className="text-sm text-gray-600">Please mark your attendance for today</p>
              </div>
            </div>
            <button
              onClick={() => setShowSelfAttendanceModal(true)}
              className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors font-medium"
            >
              Mark Now
            </button>
          </div>
        )}
      </div>

      {/* Today's Classes */}
      <div className="bg-white rounded-xl shadow-md p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Calendar size={20} />
          Today's Classes - {new Date().toLocaleDateString('en-US', { weekday: 'long' })}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {todayClasses.map((classItem) => (
            <div
              key={classItem.id}
              className={`border rounded-lg p-4 cursor-pointer transition-all ${
                selectedClass?.id === classItem.id
                  ? 'border-purple-500 bg-purple-50'
                  : 'border-gray-200 hover:border-purple-300 hover:bg-gray-50'
              }`}
              onClick={() => {
                setSelectedClass(classItem);
                setShowAttendanceModal(true);
              }}
            >
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-semibold text-gray-900">{classItem.courseName}</h3>
                <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">
                  {classItem.subject}
                </span>
              </div>
              <div className="space-y-1 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <Clock size={14} />
                  {classItem.startTime} - {classItem.endTime}
                </div>
                <div className="flex items-center gap-2">
                  <Users size={14} />
                  {classItem.classroom} • Max {classItem.maxStudents} students
                </div>
              </div>
              <button className="mt-3 w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium">
                Mark Student Attendance
              </button>
            </div>
          ))}
          {todayClasses.length === 0 && (
            <div className="col-span-full text-center py-8">
              <Calendar className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No classes today</h3>
              <p className="mt-1 text-sm text-gray-500">You have no scheduled classes for today</p>
            </div>
          )}
        </div>
      </div>

      {/* Attendance Modal */}
      {showAttendanceModal && selectedClass && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Mark Attendance</h2>
                  <p className="text-sm text-gray-600 mt-1">
                    {selectedClass.courseName} • {selectedClass.startTime} - {selectedClass.endTime}
                  </p>
                </div>
                <button
                  onClick={() => setShowAttendanceModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6">
              {/* Date Selector */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Date</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-blue-50 p-4 rounded-lg text-center">
                  <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
                  <div className="text-sm text-blue-800">Total Students</div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg text-center">
                  <div className="text-2xl font-bold text-green-600">{stats.present}</div>
                  <div className="text-sm text-green-800">Present</div>
                </div>
                <div className="bg-red-50 p-4 rounded-lg text-center">
                  <div className="text-2xl font-bold text-red-600">{stats.absent}</div>
                  <div className="text-sm text-red-800">Absent</div>
                </div>
                <div className="bg-yellow-50 p-4 rounded-lg text-center">
                  <div className="text-2xl font-bold text-yellow-600">{stats.late}</div>
                  <div className="text-sm text-yellow-800">Late</div>
                </div>
              </div>

              {/* Bulk Actions */}
              <div className="flex flex-wrap gap-2 mb-6">
                <button
                  onClick={() => handleBulkAttendance('present')}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                >
                  Mark All Present
                </button>
                <button
                  onClick={() => handleBulkAttendance('absent')}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                >
                  Mark All Absent
                </button>
                <button
                  onClick={() => handleBulkAttendance('late')}
                  className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors text-sm font-medium"
                >
                  Mark All Late
                </button>
              </div>

              {/* Search */}
              <div className="mb-6">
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

              {/* Students List */}
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {students
                  .filter(student => 
                    student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    student.email?.toLowerCase().includes(searchTerm.toLowerCase())
                  )
                  .map((student) => (
                  <div
                    key={student.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                        <Users size={16} className="text-purple-600" />
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{student.name}</div>
                        <div className="text-sm text-gray-500">{student.email}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {['present', 'late', 'absent'].map((status) => (
                        <button
                          key={status}
                          onClick={() => handleAttendanceChange(student.id, status)}
                          className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                            attendanceData[student.id] === status
                              ? getStatusColor(status)
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 mt-6 pt-6 border-t border-gray-200">
                <button
                  onClick={() => setShowAttendanceModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveAttendance}
                  disabled={saving}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Saving...' : 'Save Attendance'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Teacher Self Attendance Modal */}
      {showSelfAttendanceModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Mark My Attendance</h2>
                  <p className="text-sm text-gray-600 mt-1">
                    {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                </div>
                <button
                  onClick={() => setShowSelfAttendanceModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6">
              <form onSubmit={(e) => { e.preventDefault(); handleSaveSelfAttendance(); }} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Attendance Status</label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {attendanceStatuses.map((status) => (
                      <button
                        key={status.value}
                        type="button"
                        onClick={() => setSelfAttendanceData({...selfAttendanceData, status: status.value})}
                        className={`p-3 rounded-lg border-2 transition-all ${
                          selfAttendanceData.status === status.value
                            ? 'border-purple-500 bg-purple-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex flex-col items-center gap-2">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${status.color}`}>
                            {status.value === 'present' ? <CheckCircle size={16} /> :
                             status.value === 'late' ? <Clock size={16} /> :
                             status.value === 'leave' ? <AlertCircle size={16} /> :
                             <XCircle size={16} />}
                          </div>
                          <span className="text-sm font-medium">{status.label}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Check In Time</label>
                    <input
                      type="time"
                      value={selfAttendanceData.checkInTime}
                      onChange={(e) => setSelfAttendanceData({...selfAttendanceData, checkInTime: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Check Out Time</label>
                    <input
                      type="time"
                      value={selfAttendanceData.checkOutTime}
                      onChange={(e) => setSelfAttendanceData({...selfAttendanceData, checkOutTime: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>
                </div>

                {selfAttendanceData.status === 'late' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Late Reason</label>
                    <input
                      type="text"
                      value={selfAttendanceData.lateReason}
                      onChange={(e) => setSelfAttendanceData({...selfAttendanceData, lateReason: e.target.value})}
                      placeholder="Reason for being late"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>
                )}

                {selfAttendanceData.status === 'leave' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Leave Type</label>
                    <select
                      value={selfAttendanceData.leaveType}
                      onChange={(e) => setSelfAttendanceData({...selfAttendanceData, leaveType: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    >
                      <option value="">Select Leave Type</option>
                      {leaveTypes.map(type => (
                        <option key={type.value} value={type.value}>{type.label}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Additional Notes</label>
                  <textarea
                    value={selfAttendanceData.notes}
                    onChange={(e) => setSelfAttendanceData({...selfAttendanceData, notes: e.target.value})}
                    placeholder="Any additional information..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setShowSelfAttendanceModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {saving ? 'Saving...' : 'Save Attendance'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherAttendance;
