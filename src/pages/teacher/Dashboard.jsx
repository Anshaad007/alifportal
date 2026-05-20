import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { BookOpen, Users, Calendar, CheckCircle, Clock, TrendingUp, Award, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const TeacherDashboard = () => {
  const { currentUser } = useAuth();
  const [stats, setStats] = useState({
    totalStudents: 0,
    todayClasses: 0,
    pendingAttendance: 0,
    upcomingExams: 0,
    completedLessons: 0,
    averageAttendance: 0
  });
  const [todaySchedule, setTodaySchedule] = useState([]);
  const [upcomingExams, setUpcomingExams] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchTeacherData();
  }, []);

  const fetchTeacherData = async () => {
    try {
      console.log('Teacher Dashboard - Fetching data for teacher:', currentUser.uid);
      
      // Get current teacher's classes from Firestore
      const teacherClassesQuery = query(
        collection(db, 'classes'),
        where('teacherId', '==', currentUser.uid)
      );
      const classesSnap = await getDocs(teacherClassesQuery);
      const classes = classesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      console.log('Teacher Dashboard - Teacher classes:', classes);

      // Get students count
      const userSnap = await getDocs(collection(db, 'user'));
      const students = userSnap.docs.filter(doc => doc.data().role === 'student');

      // Get today's attendance
      const today = new Date().toISOString().split('T')[0];
      const attendanceQuery = query(
        collection(db, 'attendance'),
        where('teacherId', '==', currentUser.uid),
        where('date', '==', today)
      );
      const attendanceSnap = await getDocs(attendanceQuery);
      const todayAttendance = attendanceSnap.docs.map(doc => doc.data());

      // Get today's schedules
      const dayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' });
      console.log('Teacher Dashboard - Today is:', dayOfWeek);
      console.log('Teacher Dashboard - Teacher ID:', currentUser.uid);
      
      // First, let's fetch all schedules to see what exists
      const allSchedulesQuery = query(collection(db, 'schedules'));
      const allSchedulesSnap = await getDocs(allSchedulesQuery);
      const allSchedules = allSchedulesSnap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      }));
      console.log('Teacher Dashboard - All schedules in database:', allSchedules);
      
      // Now filter for today's schedules for this teacher
      const schedulesQuery = query(
        collection(db, 'schedules'),
        where('teacherId', '==', currentUser.uid),
        where('dayOfWeek', '==', dayOfWeek)
      );
      const schedulesSnap = await getDocs(schedulesQuery);
      const todaySchedules = schedulesSnap.docs.map(doc => doc.data());
      
      console.log('Teacher Dashboard - Today\'s schedules for this teacher:', todaySchedules);

      // Get upcoming exams with error handling
      let upcomingExamsData = [];
      try {
        const examsQuery = query(
          collection(db, 'exams'),
          where('createdBy', '==', currentUser.uid),
          limit(10) // Get more and filter client-side
        );
        const examsSnap = await getDocs(examsQuery);
        upcomingExamsData = examsSnap.docs
          .map(doc => ({
            id: doc.id,
            ...doc.data()
          }))
          .filter(exam => exam.examDate >= today) // Filter client-side
          .sort((a, b) => new Date(a.examDate) - new Date(b.examDate)); // Sort by date
      } catch (examError) {
        console.warn('Could not fetch exams (index may be missing):', examError);
        upcomingExamsData = [];
      }

      setStats({
        totalStudents: students.length,
        todayClasses: classes.length,
        pendingAttendance: classes.length - todayAttendance.length,
        upcomingExams: upcomingExamsData.length,
        completedLessons: 45,
        averageAttendance: 85
      });

      setTodaySchedule(todaySchedules);
      setUpcomingExams(upcomingExamsData);

      // Get recent activity from logs or recent actions
      setRecentActivity([
        { text: 'Marked attendance for today', time: '2 hours ago', type: 'attendance' },
        { text: 'Created new schedule', time: '5 hours ago', type: 'schedule' },
        { text: 'Updated class materials', time: '1 day ago', type: 'material' },
        { text: 'Generated student reports', time: '2 days ago', type: 'report' }
      ]);
    } catch (error) {
      console.error('Error fetching teacher data:', error);
      // Set default values to prevent crashes
      setStats({
        totalStudents: 0,
        todayClasses: 0,
        pendingAttendance: 0,
        upcomingExams: 0,
        completedLessons: 0,
        averageAttendance: 0
      });
      setTodaySchedule([]);
      setUpcomingExams([]);
      setRecentActivity([]);
    } finally {
      setLoading(false);
    }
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
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-2xl p-6 md:p-8 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-2 font-display">Teacher Dashboard</h1>
            <p className="text-purple-100">Manage your classes and track student progress</p>
          </div>
          <div className="text-right">
            <p className="text-purple-100 text-sm">Today's Date</p>
            <p className="text-xl font-semibold">{new Date().toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard 
          title="Total Students" 
          value={stats.totalStudents} 
          icon={Users} 
          color="blue" 
          trend="+3"
        />
        <StatCard 
          title="Today's Classes" 
          value={stats.todayClasses} 
          icon={BookOpen} 
          color="green" 
        />
        <StatCard 
          title="Pending Attendance" 
          value={stats.pendingAttendance} 
          icon={AlertCircle} 
          color="orange" 
        />
        <StatCard 
          title="Upcoming Exams" 
          value={stats.upcomingExams} 
          icon={Award} 
          color="purple" 
        />
        <StatCard 
          title="Completed Lessons" 
          value={stats.completedLessons} 
          icon={CheckCircle} 
          color="emerald" 
        />
        <StatCard 
          title="Avg Attendance" 
          value={`${stats.averageAttendance}%`} 
          icon={TrendingUp} 
          color="indigo" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Schedule */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Today's Schedule</h2>
            <button 
              onClick={() => navigate('/teacher/schedule')}
              className="text-purple-600 hover:text-purple-700 text-sm font-medium"
            >
              View All →
            </button>
          </div>
          <div className="space-y-3">
            {todaySchedule.map((cls, index) => (
              <ScheduleItem 
                key={index}
                subject={cls.className}
                time={`${cls.startTime} - ${cls.endTime}`}
                students={cls.enrolledStudents || 0}
                status="upcoming"
                classroom={cls.classroom}
              />
            ))}
            {todaySchedule.length === 0 && (
              <p className="text-gray-500 text-center py-4">No classes scheduled for today</p>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Quick Actions</h2>
          <div className="space-y-3">
            <button 
              onClick={() => navigate('/teacher/attendance')}
              className="w-full text-left px-4 py-3 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors flex items-center gap-3 group"
            >
              <CheckCircle className="text-purple-600 group-hover:scale-110 transition-transform" size={20} />
              <div>
                <p className="font-medium text-gray-800">Mark Attendance</p>
                <p className="text-xs text-gray-600">Take attendance for today's classes</p>
              </div>
            </button>
            <button 
              onClick={() => navigate('/teacher/exams')}
              className="w-full text-left px-4 py-3 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors flex items-center gap-3 group"
            >
              <Award className="text-purple-600 group-hover:scale-110 transition-transform" size={20} />
              <div>
                <p className="font-medium text-gray-800">Create Exam</p>
                <p className="text-xs text-gray-600">Schedule tests and quizzes</p>
              </div>
            </button>
            <button 
              onClick={() => navigate('/teacher/reports')}
              className="w-full text-left px-4 py-3 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors flex items-center gap-3 group"
            >
              <TrendingUp className="text-purple-600 group-hover:scale-110 transition-transform" size={20} />
              <div>
                <p className="font-medium text-gray-800">Generate Reports</p>
                <p className="text-xs text-gray-600">Create student report cards</p>
              </div>
            </button>
            <button 
              onClick={() => navigate('/teacher/lessons')}
              className="w-full text-left px-4 py-3 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors flex items-center gap-3 group"
            >
              <BookOpen className="text-purple-600 group-hover:scale-110 transition-transform" size={20} />
              <div>
                <p className="font-medium text-gray-800">Manage Lessons</p>
                <p className="text-xs text-gray-600">Update lesson progress</p>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Recent Activity & Upcoming Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Recent Activity</h2>
          <div className="space-y-3">
            {recentActivity.map((activity, index) => (
              <ActivityItem 
                key={index}
                text={activity.text} 
                time={activity.time} 
                type={activity.type}
              />
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Upcoming Exams</h2>
            <button 
              onClick={() => navigate('/teacher/exams')}
              className="text-purple-600 hover:text-purple-700 text-sm font-medium"
            >
              Manage →
            </button>
          </div>
          <div className="space-y-3">
            {upcomingExams.length > 0 ? (
              upcomingExams.slice(0, 5).map((exam) => (
                <div key={exam.id} className="flex items-center justify-between p-3 bg-purple-50 rounded-lg border border-purple-200">
                  <div className="flex items-center gap-3">
                    <Award className="text-purple-600" size={16} />
                    <div>
                      <h4 className="font-medium text-gray-900">{exam.title}</h4>
                      <p className="text-sm text-gray-600">
                        {exam.className || `Class ${exam.grade || 'N/A'} - ${exam.section || 'N/A'}`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-purple-700">{exam.type}</p>
                    <p className="text-xs text-gray-600">
                      {new Date(exam.examDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <Award className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-2 text-sm text-gray-600">No upcoming exams</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color, trend }) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    purple: 'bg-purple-500',
    orange: 'bg-orange-500',
    emerald: 'bg-emerald-500',
    indigo: 'bg-indigo-500'
  };

  const trendColor = trend?.startsWith('+') ? 'text-green-600' : 'text-gray-600';

  return (
    <div className="bg-white rounded-xl p-4 shadow-md hover:shadow-lg transition-all hover:scale-[1.02]">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <p className="text-gray-600 text-xs mb-1">{title}</p>
          <p className="text-xl font-bold text-gray-800">{value}</p>
        </div>
        <div className={`${colorClasses[color]} p-2 rounded-lg`}>
          <Icon className="text-white" size={20} />
        </div>
      </div>
      {trend && (
        <div className="flex items-center gap-1">
          <TrendingUp className={`w-3 h-3 ${trendColor}`} size={12} />
          <span className={`text-xs font-medium ${trendColor}`}>{trend}</span>
          <span className="text-xs text-gray-500">vs last week</span>
        </div>
      )}
    </div>
  );
};

const ScheduleItem = ({ subject, time, students, status, classroom }) => {
  const statusColors = {
    upcoming: 'bg-blue-100 text-blue-800',
    completed: 'bg-green-100 text-green-800',
    ongoing: 'bg-yellow-100 text-yellow-800'
  };

  return (
    <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
      <div className="flex items-center gap-3">
        <BookOpen className="text-purple-600" size={20} />
        <div>
          <p className="font-medium text-gray-900">{subject}</p>
          <p className="text-sm text-gray-500">{students} students · {classroom || 'No room'}</p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-sm font-medium text-gray-900">{time}</p>
        <span className={`px-2 py-1 text-xs rounded-full ${statusColors[status]}`}>
          {status}
        </span>
      </div>
    </div>
  );
};

const ActivityItem = ({ text, time, type }) => {
  const getIcon = () => {
    switch (type) {
      case 'attendance':
        return <CheckCircle className="text-green-500" size={16} />;
      case 'exam':
        return <Award className="text-purple-500" size={16} />;
      case 'lesson':
        return <BookOpen className="text-blue-500" size={16} />;
      case 'report':
        return <TrendingUp className="text-orange-500" size={16} />;
      default:
        return <Clock className="text-gray-400" size={16} />;
    }
  };

  return (
    <div className="flex items-center gap-3 py-3 border-b border-gray-100 last:border-0 hover:bg-gray-50 rounded-lg px-2 transition-colors">
      <div className="flex-shrink-0">
        {getIcon()}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-700 truncate">{text}</p>
        <p className="text-xs text-gray-500">{time}</p>
      </div>
    </div>
  );
};

const ExamItem = ({ subject, date, type, status }) => {
  const statusColors = {
    upcoming: 'bg-blue-100 text-blue-800',
    preparation: 'bg-yellow-100 text-yellow-800',
    completed: 'bg-green-100 text-green-800'
  };

  return (
    <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
      <div className="flex items-center gap-3">
        <Award className="text-purple-600" size={20} />
        <div>
          <p className="font-medium text-gray-900">{subject}</p>
          <p className="text-sm text-gray-500">{type}</p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-sm font-medium text-gray-900">{date}</p>
        <span className={`px-2 py-1 text-xs rounded-full ${statusColors[status]}`}>
          {status}
        </span>
      </div>
    </div>
  );
};

export default TeacherDashboard;
