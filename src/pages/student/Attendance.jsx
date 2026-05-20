import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Calendar, CheckCircle, XCircle, TrendingUp, Clock, AlertCircle, Filter } from 'lucide-react';
import { Doughnut, Bar, Line } from 'react-chartjs-2';

const StudentAttendance = () => {
  const { currentUser } = useAuth();
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [showDetailedView, setShowDetailedView] = useState(false);
  const [selectedCourseDetails, setSelectedCourseDetails] = useState(null);

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        const studentsRef = collection(db, 'students');
        const studentQuery = query(studentsRef, where('userId', '==', currentUser.uid));
        const studentSnap = await getDocs(studentQuery);
        
        if (!studentSnap.empty) {
          const studentId = studentSnap.docs[0].id;
          
          // Fetch attendance records
          const attendanceRef = collection(db, 'attendance');
          const attendanceQuery = query(
            attendanceRef, 
            where('studentId', '==', studentId),
            orderBy('date', 'desc')
          );
          const attendanceSnap = await getDocs(attendanceQuery);
          
          // Group by course
          const attendanceByCourse = {};
          attendanceSnap.docs.forEach(doc => {
            const data = doc.data();
            if (!attendanceByCourse[data.courseId]) {
              attendanceByCourse[data.courseId] = {
                courseId: data.courseId,
                courseName: data.courseName || 'Unknown Course',
                records: []
              };
            }
            attendanceByCourse[data.courseId].records.push(data);
          });

          setAttendanceData(Object.values(attendanceByCourse));
        }
      } catch (error) {
        console.error('Error fetching attendance:', error);
      } finally {
        setLoading(false);
      }
    };

    if (currentUser) {
      fetchAttendance();
    }
  }, [currentUser]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-islamic-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading attendance...</p>
        </div>
      </div>
    );
  }

  // Calculate overall stats
  const totalClasses = attendanceData.reduce((sum, course) => sum + course.records.length, 0);
  const attendedClasses = attendanceData.reduce(
    (sum, course) => sum + course.records.filter(r => r.status === 'present').length, 
    0
  );
  const overallPercentage = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 0;

  const doughnutData = {
    labels: ['Present', 'Absent'],
    datasets: [{
      data: [attendedClasses, totalClasses - attendedClasses],
      backgroundColor: ['#16a34a', '#dc2626'],
      borderWidth: 0
    }]
  };

  return (
    <div className="space-y-6 px-2 sm:px-4 pb-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-islamic-600 to-islamic-700 text-white rounded-2xl p-4 sm:p-6 shadow-lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold mb-1 sm:mb-2">My Attendance</h1>
            <p className="text-sm sm:text-base text-islamic-100">Track your attendance and academic performance</p>
          </div>
          <div className="flex items-center gap-2">
            <Calendar size={20} />
            <span className="font-medium">Student Portal</span>
          </div>
        </div>
      </div>

      {/* Overall Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Classes" value={totalClasses} icon={Calendar} color="blue" />
        <StatCard title="Present" value={attendedClasses} icon={CheckCircle} color="green" />
        <StatCard title="Absent" value={totalClasses - attendedClasses} icon={XCircle} color="red" />
        <StatCard title="Percentage" value={`${overallPercentage}%`} icon={TrendingUp} color="purple" />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-md p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex items-center gap-2">
            <Filter size={20} className="text-gray-400" />
            <span className="font-medium text-gray-700">Filters:</span>
          </div>
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="all">All Time</option>
            <option value="month">This Month</option>
            <option value="week">This Week</option>
          </select>
          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="all">All Classes</option>
            {attendanceData.map(course => (
              <option key={course.courseId} value={course.courseId}>
                {course.courseName}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="bg-white rounded-xl shadow-md p-4 sm:p-6">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Overall Attendance</h2>
          <div className="h-64 flex items-center justify-center">
            <Doughnut 
              data={doughnutData} 
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'bottom',
                    labels: {
                      padding: 20,
                      font: { size: 12 }
                    }
                  }
                }
              }} 
            />
          </div>
          <div className="mt-4 text-center">
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
              overallPercentage >= 75 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            }`}>
              {overallPercentage >= 75 ? <CheckCircle size={16} className="mr-1" /> : <AlertCircle size={16} className="mr-1" />}
              {overallPercentage}% {overallPercentage >= 75 ? 'Good' : 'Needs Improvement'}
            </div>
          </div>
        </div>

        {/* Class-wise breakdown */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-md p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Class-wise Attendance</h2>
            <button
              onClick={() => setShowDetailedView(!showDetailedView)}
              className="text-sm text-islamic-600 hover:text-islamic-800 font-medium"
            >
              {showDetailedView ? 'Simple View' : 'Detailed View'}
            </button>
          </div>
          {attendanceData.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No attendance records</h3>
              <p className="mt-1 text-sm text-gray-500">Your attendance will appear here once teachers mark it</p>
            </div>
          ) : (
            <div className="space-y-4">
              {attendanceData.map((course) => {
                const total = course.records.length;
                const present = course.records.filter(r => r.status === 'present').length;
                const late = course.records.filter(r => r.status === 'late').length;
                const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
                
                return (
                  <div key={course.courseId} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-gray-800">{course.courseName}</h3>
                      <span className={`text-sm font-bold ${
                        percentage >= 75 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {percentage}%
                      </span>
                    </div>
                    <div className="h-3 bg-gray-200 rounded-full overflow-hidden mb-2">
                      <div
                        className={`h-full transition-all ${
                          percentage >= 75 ? 'bg-green-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-sm text-gray-600">
                      <span>{present} / {total} classes</span>
                      {late > 0 && <span className="text-yellow-600">{late} late</span>}
                      {percentage < 75 && (
                        <span className="text-red-600 font-semibold">Below 75%</span>
                      )}
                    </div>
                    {showDetailedView && (
                      <button
                        onClick={() => setSelectedCourseDetails(course)}
                        className="mt-3 text-sm text-islamic-600 hover:text-islamic-800 font-medium"
                      >
                        View Details →
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Detailed Class Modal */}
      {selectedCourseDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900">{selectedCourseDetails.courseName}</h2>
                <button
                  onClick={() => setSelectedCourseDetails(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="p-6">
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {selectedCourseDetails.records
                  .sort((a, b) => new Date(b.date) - new Date(a.date))
                  .map((record, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        record.status === 'present' ? 'bg-green-100' :
                        record.status === 'late' ? 'bg-yellow-100' :
                        'bg-red-100'
                      }`}>
                        {record.status === 'present' ? <CheckCircle size={16} className="text-green-600" /> :
                         record.status === 'late' ? <Clock size={16} className="text-yellow-600" /> :
                         <XCircle size={16} className="text-red-600" />}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{record.date}</p>
                        <p className="text-sm text-gray-500">
                          {record.status === 'present' ? 'Present' :
                           record.status === 'late' ? 'Late' : 'Absent'}
                        </p>
                      </div>
                    </div>
                    <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                      record.status === 'present' ? 'bg-green-100 text-green-800' :
                      record.status === 'late' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {record.status.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color }) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    red: 'bg-red-500',
    purple: 'bg-purple-500'
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-600 text-sm mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-800">{value}</p>
        </div>
        <div className={`${colorClasses[color]} p-3 rounded-lg`}>
          <Icon className="text-white" size={24} />
        </div>
      </div>
    </div>
  );
};

export default StudentAttendance;
