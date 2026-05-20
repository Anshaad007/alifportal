import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, orderBy, doc, getDoc, limit } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { 
  BookOpen, 
  Calendar, 
  CreditCard, 
  TrendingUp, 
  AlertCircle,
  CheckCircle,
  Clock,
  DollarSign,
  Award,
  FileText,
  Bell,
  User,
  ChevronDown,
  LogOut,
  Settings
} from 'lucide-react';
import { 
  getSubscriptionStatus, 
  getDaysRemaining,
  isInGracePeriod 
} from '../../utils/subscription';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const StudentDashboard = () => {
  const { currentUser, logout } = useAuth();
  const [studentData, setStudentData] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [fees, setFees] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [scheduledClasses, setScheduledClasses] = useState([]);
  const [exams, setExams] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch student data
        // Admin stores student profiles in 'user' collection with the Auth UID as doc id
        const userRef = doc(db, 'user', currentUser.uid);
        const userDocSnap = await getDoc(userRef);

        if (userDocSnap.exists() && userDocSnap.data()?.role === 'student') {
          setStudentData({ id: userDocSnap.id, ...userDocSnap.data() });
        } else {
          // Set empty arrays if no student found
          setStudentData(null);
        }

        // Fetch announcements
        const announcementsRef = collection(db, 'announcements');
        const announceSnap = await getDocs(announcementsRef);
        setAnnouncements(
          announceSnap.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 5)
        );

        // Fetch fees data from Firestore
        if (userDocSnap.exists() && userDocSnap.data()?.role === 'student') {
          const feesQuery = query(
            collection(db, 'fees'),
            where('studentId', '==', currentUser.uid)
          );
          const feesSnap = await getDocs(feesQuery);
          const feesData = feesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setFees(feesData);

          // Fetch attendance data
          const attendanceQuery = query(
            collection(db, 'attendance'),
            where('studentId', '==', currentUser.uid),
            limit(50) // Get more records and sort client-side
          );
          const attendanceSnap = await getDocs(attendanceQuery);
          const attendanceData = attendanceSnap.docs
            .map(doc => ({ 
              id: doc.id, 
              ...doc.data() 
            }))
            .sort((a, b) => new Date(b.date) - new Date(a.date)) // Sort client-side
            .slice(0, 10); // Take only the latest 10
          setAttendance(attendanceData);

          // Fetch scheduled classes for this student based on class assignment
          if (userDocSnap.data()?.className) {
            const studentClassName = userDocSnap.data().className;
            console.log('Student className:', studentClassName);
            
            // Try multiple possible formats for className matching
            const possibleClassNames = [
              studentClassName,
              studentClassName.replace('Class ', 'Class ').trim(), // normalize spaces
              // If student has grade and section separately, try combinations
              ...(userDocSnap.data().grade && userDocSnap.data().section ? [
                `${userDocSnap.data().grade} - ${userDocSnap.data().section}`,
                `${userDocSnap.data().grade} ${userDocSnap.data().section}`
              ] : []),
              // If className doesn't have section, try adding common sections
              ...(!studentClassName.includes('-') ? [
                `${studentClassName} - A`,
                `${studentClassName} - B`,
                `${studentClassName} - C`,
                `${studentClassName} - D`
              ] : [])
            ];
            
            // Fetch all schedules and filter client-side to find matches
            const allSchedulesQuery = query(collection(db, 'schedules'));
            const allSchedulesSnap = await getDocs(allSchedulesQuery);
            const allSchedulesData = allSchedulesSnap.docs.map(doc => ({ 
              id: doc.id, 
              ...doc.data() 
            }));
            
            // Filter schedules that match any of the possible className formats
            const matchedSchedules = allSchedulesData.filter(schedule => 
              possibleClassNames.includes(schedule.className)
            );
            
            console.log('Found schedules for student:', matchedSchedules.length);
            setScheduledClasses(matchedSchedules);
          } else {
            console.log('No className found for student. Student data:', userDocSnap.data());
            setScheduledClasses([]);
          }

          // Fetch notifications
          const notificationsQuery = query(
            collection(db, 'notifications'),
            where('studentId', '==', currentUser.uid),
            limit(20) // Get more records and sort client-side
          );
          const notificationsSnap = await getDocs(notificationsQuery);
          const notificationsData = notificationsSnap.docs
            .map(doc => ({ 
              id: doc.id, 
              ...doc.data() 
            }))
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)) // Sort client-side
            .slice(0, 5); // Take only the latest 5
          setNotifications(notificationsData);
        } else {
          setFees([]);
          setAttendance([]);
          setScheduledClasses([]);
          setNotifications([]);
        }

        // Fetch exams data for this student's class
        if (userDocSnap.data()?.className) {
          const studentClassName = userDocSnap.data().className;
          console.log('Student className for exams:', studentClassName);
          
          // Fetch exams and filter by student's class
          const examsQuery = query(
            collection(db, 'exams'),
            orderBy('examDate', 'asc')
          );
          const examsSnap = await getDocs(examsQuery);
          const allExamsData = examsSnap.docs.map(doc => ({ 
            id: doc.id, 
            ...doc.data() 
          }));
          
          // Filter exams for this student's class
          const studentExams = allExamsData.filter(exam => {
            // Check if exam is for this student's class
            if (exam.className === studentClassName) {
              // If exam has selectedStudents, check if student is included
              if (exam.selectedStudents && exam.selectedStudents.length > 0) {
                return exam.selectedStudents.includes(currentUser.uid);
              }
              // If no selectedStudents, exam is for all students in the class
              return true;
            }
            return false;
          });
          
          console.log('Filtered exams for student:', studentExams);
          setExams(studentExams);
        } else {
          console.log('No className found for student, setting empty exams');
          setExams([]);
        }

      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (currentUser) {
      fetchDashboardData();
    }
  }, [currentUser]);

  const calculateAttendancePercentage = () => {
    if (attendance.length === 0) return 0;
    const presentDays = attendance.filter(a => a.status === 'present').length;
    return Math.round((presentDays / attendance.length) * 100);
  };

  const calculateExamAverage = () => {
    const gradedExams = exams.filter(e => e.status === 'graded' && e.marks);
    if (gradedExams.length === 0) return 0;
    const totalMarks = gradedExams.reduce((sum, exam) => sum + exam.marks, 0);
    const totalMaxMarks = gradedExams.reduce((sum, exam) => sum + exam.maxMarks, 0);
    return Math.round((totalMarks / totalMaxMarks) * 100);
  };

  const getUnreadNotifications = () => {
    return notifications.filter(n => !n.read);
  };

  const getOverdueFees = () => {
    return fees.filter(f => f.status === 'overdue');
  };

  const getUpcomingExams = () => {
    return exams.filter(e => e.status === 'upcoming');
  };

  const getUpcomingClasses = () => {
    const today = new Date();
    const currentDay = today.toLocaleDateString('en-US', { weekday: 'long' });
    const currentTime = today.toTimeString().slice(0, 5);
    
    return scheduledClasses
      .filter(cls => {
        // Show classes for today and future days
        const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const classDayIndex = dayOrder.indexOf(cls.dayOfWeek);
        const todayIndex = dayOrder.indexOf(currentDay);
        
        if (classDayIndex > todayIndex) {
          return true; // Future days this week
        } else if (classDayIndex === todayIndex && cls.startTime >= currentTime) {
          return true; // Today but not yet passed
        }
        return false;
      })
      .sort((a, b) => {
        const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const dayDiff = dayOrder.indexOf(a.dayOfWeek) - dayOrder.indexOf(b.dayOfWeek);
        if (dayDiff !== 0) return dayDiff;
        return a.startTime.localeCompare(b.startTime);
      });
  };

  const getStudentClassInfo = () => {
    if (studentData) {
      return {
        grade: studentData.grade || 'Not Assigned',
        section: studentData.section || '',
        className: studentData.className || 'Not Assigned'
      };
    }
    return { grade: 'Not Assigned', section: '', className: 'Not Assigned' };
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      paid: 'bg-green-100 text-green-800',
      overdue: 'bg-red-100 text-red-800',
      present: 'bg-green-100 text-green-800',
      absent: 'bg-red-100 text-red-800',
      late: 'bg-orange-100 text-orange-800',
      graded: 'bg-blue-100 text-blue-800',
      upcoming: 'bg-purple-100 text-purple-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getPriorityColor = (priority) => {
    const colors = {
      high: 'bg-red-100 text-red-800',
      medium: 'bg-yellow-100 text-yellow-800',
      low: 'bg-green-100 text-green-800'
    };
    return colors[priority] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-islamic-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const subscriptionStatus = studentData ? getSubscriptionStatus(studentData.subscriptionEnd) : 'inactive';
  const daysRemaining = studentData ? getDaysRemaining(studentData.subscriptionEnd) : 0;
  const inGracePeriod = studentData ? isInGracePeriod(studentData.subscriptionEnd) : false;

  // Calculate new stats
  const attendancePercentage = calculateAttendancePercentage();
  const examAverage = calculateExamAverage();
  const unreadNotifications = getUnreadNotifications();
  const overdueFees = getOverdueFees();
  const upcomingExams = getUpcomingExams();
  const upcomingClasses = getUpcomingClasses();

  // Chart data
  const chartData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      {
        label: 'Attendance %',
        data: [85, 88, 92, 87, 90, 93],
        borderColor: '#16a34a',
        backgroundColor: 'rgba(22, 163, 74, 0.1)',
        fill: true,
        tension: 0.4
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Section with Profile */}
      <div className="bg-gradient-to-r from-islamic-600 to-islamic-700 text-white rounded-2xl p-6 md:p-8 shadow-lg">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-2 font-display">
              Assalamu Alaikum, {studentData?.name || currentUser?.email?.split('@')[0]}!
            </h1>
            <p className="text-islamic-100">Welcome back to your learning journey</p>
          </div>
          
          {/* Profile Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowProfileDropdown(!showProfileDropdown)}
              className="flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2 hover:bg-white/20 transition-colors"
            >
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                <User size={18} className="text-white" />
              </div>
              <div className="text-left">
                <p className="text-sm font-medium text-white">{studentData?.name || 'Student'}</p>
                <p className="text-xs text-islamic-100">{getStudentClassInfo().className}</p>
              </div>
              <ChevronDown 
                size={16} 
                className={`text-white transition-transform ${showProfileDropdown ? 'rotate-180' : ''}`} 
              />
            </button>

            {/* Dropdown Menu */}
            {showProfileDropdown && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                <div className="p-4 border-b border-gray-200">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-islamic-100 rounded-full flex items-center justify-center">
                      <User size={20} className="text-islamic-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{studentData?.name || 'Student'}</p>
                      <p className="text-sm text-gray-600">{currentUser?.email}</p>
                      <p className="text-xs text-islamic-600 font-medium">{getStudentClassInfo().className}</p>
                    </div>
                  </div>
                </div>
                
                <div className="py-2">
                  <button className="w-full flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors">
                    <User size={16} />
                    <span>View Profile</span>
                  </button>
                  <button className="w-full flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors">
                    <Settings size={16} />
                    <span>Settings</span>
                  </button>
                  <button className="w-full flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors">
                    <FileText size={16} />
                    <span>My Reports</span>
                  </button>
                  <div className="border-t border-gray-200 mt-2 pt-2">
                    <button 
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-2 text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <LogOut size={16} />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Alert Notifications */}
      {overdueFees.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="text-red-600" size={24} />
            <div>
              <h3 className="text-red-800 font-semibold">Payment Required</h3>
              <p className="text-red-600 text-sm">
                You have {overdueFees.length} overdue fee(s). Total amount: ${overdueFees.reduce((sum, fee) => sum + fee.amount, 0)}
              </p>
            </div>
          </div>
        </div>
      )}

      {upcomingExams.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <Calendar className="text-blue-600" size={24} />
            <div>
              <h3 className="text-blue-800 font-semibold">Upcoming Exams</h3>
              <p className="text-blue-600 text-sm">
                You have {upcomingExams.length} exam(s) scheduled. Next exam: {upcomingExams[0]?.title} on {upcomingExams[0]?.examDate}
              </p>
            </div>
          </div>
        </div>
      )}

      {upcomingClasses.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <BookOpen className="text-green-600" size={24} />
            <div>
              <h3 className="text-green-800 font-semibold">Upcoming Classes</h3>
              <p className="text-green-600 text-sm">
                You have {upcomingClasses.length} class(es) scheduled. Next class: {upcomingClasses[0]?.className || 'Class'} on {upcomingClasses[0]?.dayOfWeek} at {upcomingClasses[0]?.startTime} in {upcomingClasses[0]?.classroom || 'TBA'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Subscription Status Alert */}
      {subscriptionStatus === 'expired' && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg flex items-start gap-3">
          <AlertCircle className="text-red-500 mt-0.5" size={20} />
          <div>
            <h3 className="font-semibold text-red-800">Subscription Expired</h3>
            <p className="text-red-700 text-sm">Please renew your subscription to continue accessing your learning materials.</p>
          </div>
        </div>
      )}

      {inGracePeriod && (
        <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded-lg flex items-start gap-3">
          <Clock className="text-yellow-600 mt-0.5" size={20} />
          <div>
            <h3 className="font-semibold text-yellow-800">Grace Period Active</h3>
            <p className="text-yellow-700 text-sm">You have {5 - Math.abs(daysRemaining)} days remaining in your grace period.</p>
          </div>
        </div>
      )}

      {/* Weekly Schedule */}
      {scheduledClasses.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Weekly Schedule</h3>
            <Calendar className="text-islamic-600" size={20} />
          </div>
          <div className="space-y-3">
            {scheduledClasses
              .sort((a, b) => {
                const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
                const dayComparison = dayOrder.indexOf(a.dayOfWeek) - dayOrder.indexOf(b.dayOfWeek);
                if (dayComparison !== 0) return dayComparison;
                return a.startTime.localeCompare(b.startTime);
              })
              .map(schedule => (
                <div key={schedule.id} className="flex items-center justify-between p-4 bg-islamic-50 rounded-lg border border-islamic-200">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-islamic-600 rounded-lg flex items-center justify-center">
                      <BookOpen className="text-white" size={20} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">{schedule.className}</h4>
                      <p className="text-sm text-gray-600">with {schedule.teacherName}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-islamic-700">{schedule.dayOfWeek}</p>
                    <p className="text-sm text-gray-600">{schedule.startTime} - {schedule.endTime}</p>
                    <p className="text-sm text-gray-600">{schedule.classroom}</p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Attendance"
          value={`${attendancePercentage}%`}
          icon={Calendar}
          color="green"
          subtitle={`${attendance.filter(a => a.status === 'present').length}/${attendance.length} days`}
        />
        <StatCard
          title="Exam Average"
          value={`${examAverage}%`}
          icon={Award}
          color="blue"
          subtitle={`${exams.filter(e => e.status === 'graded').length} exams`}
        />
        <StatCard
          title="Pending Fees"
          value={`$${fees.filter(f => f.status === 'pending').reduce((sum, fee) => sum + fee.amount, 0)}`}
          icon={DollarSign}
          color="orange"
          subtitle={`${fees.filter(f => f.status === 'pending').length} pending`}
        />
        <StatCard
          title="Notifications"
          value={unreadNotifications.length}
          icon={Bell}
          color="purple"
          subtitle={`${unreadNotifications.length} unread`}
        />
      </div>

      {/* Recent Attendance and Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Attendance */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Recent Attendance</h3>
            <button className="text-islamic-600 hover:text-islamic-800 text-sm font-medium">
              View All
            </button>
          </div>
          <div className="space-y-3">
            {attendance.slice(0, 5).map((record, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${
                    record.status === 'present' ? 'bg-green-500' :
                    record.status === 'absent' ? 'bg-red-500' : 'bg-orange-500'
                  }`} />
                  <div>
                    <p className="font-medium text-gray-900">{record.date}</p>
                    <p className="text-sm text-gray-500">{record.className}</p>
                  </div>
                </div>
                <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(record.status)}`}>
                  {record.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Exams */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Recent Exams</h3>
            <button className="text-islamic-600 hover:text-islamic-800 text-sm font-medium">
              View All
            </button>
          </div>
          <div className="space-y-3">
            {exams.length > 0 ? (
              exams.slice(0, 5).map((exam) => (
                <div key={exam.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{exam.title}</p>
                    <p className="text-sm text-gray-500">{exam.type} • {exam.examDate}</p>
                    <p className="text-xs text-gray-400">{exam.className}</p>
                  </div>
                  <div className="text-right">
                    {exam.status === 'graded' ? (
                      <div>
                        <p className="font-semibold text-gray-900">{exam.marks}/{exam.maxMarks}</p>
                        <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(exam.status)}`}>
                          {exam.grade}
                        </span>
                      </div>
                    ) : (
                      <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(exam.status)}`}>
                        {exam.status}
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <Award className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-2 text-sm text-gray-600">No exams found for your class</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Fee Status */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800">Fee Status</h3>
          <button className="text-islamic-600 hover:text-islamic-800 text-sm font-medium">
            View All Fees
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 text-sm font-medium text-gray-700">Fee Type</th>
                <th className="text-left py-2 text-sm font-medium text-gray-700">Amount</th>
                <th className="text-left py-2 text-sm font-medium text-gray-700">Due Date</th>
                <th className="text-left py-2 text-sm font-medium text-gray-700">Status</th>
              </tr>
            </thead>
            <tbody>
              {fees.map((fee) => (
                <tr key={fee.id} className="border-b border-gray-100">
                  <td className="py-3">
                    <p className="font-medium text-gray-900">{fee.feeType}</p>
                    <p className="text-sm text-gray-500">{fee.description}</p>
                  </td>
                  <td className="py-3 font-medium text-gray-900">${fee.amount}</td>
                  <td className="py-3 text-gray-900">{fee.dueDate}</td>
                  <td className="py-3">
                    <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(fee.status)}`}>
                      {fee.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts and Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Progress Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Attendance Progress</h2>
          <div className="h-64">
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>

        {/* Quick Info */}
        <div className="bg-white rounded-xl p-6 shadow-md space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Quick Info</h2>
          {studentData && (
            <div className="space-y-3">
              <InfoItem label="Student ID" value={studentData.studentId} />
              <InfoItem label="Plan Type" value={studentData.planType} />
              <InfoItem label="Status" value={
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                  subscriptionStatus === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                  {subscriptionStatus}
                </span>
              } />
              <InfoItem 
                label="Valid Until" 
                value={studentData.subscriptionEnd ? new Date(studentData.subscriptionEnd).toLocaleDateString() : 'N/A'} 
              />
            </div>
          )}
        </div>
      </div>

      {/* Notifications */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800">Recent Notifications</h3>
          <button className="text-islamic-600 hover:text-islamic-800 text-sm font-medium">
            View All
          </button>
        </div>
        <div className="space-y-3">
          {notifications.slice(0, 5).map((notification) => (
            <div key={notification.id} className={`p-4 rounded-lg border ${
              !notification.read ? 'bg-islamic-50 border-islamic-200' : 'bg-gray-50 border-gray-200'
            }`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold text-gray-900">{notification.title}</h4>
                    {!notification.read && (
                      <span className="w-2 h-2 bg-islamic-600 rounded-full"></span>
                    )}
                    <span className={`px-2 py-1 text-xs rounded-full ${getPriorityColor(notification.priority)}`}>
                      {notification.priority}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{notification.message}</p>
                  <p className="text-xs text-gray-500">{notification.date}</p>
                </div>
                <div className="ml-4">
                  {getNotificationIcon(notification.type)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Announcements */}
      <div className="bg-white rounded-xl p-6 shadow-md">
        <h2 className="text-lg font-semibold mb-4 text-gray-800 flex items-center gap-2">
          <AlertCircle size={20} className="text-islamic-600" />
          Recent Announcements
        </h2>
        <div className="space-y-3">
          {announcements.length > 0 ? (
            announcements.map((announcement) => (
              <div key={announcement.id} className="border-l-4 border-islamic-600 pl-4 py-2">
                <h3 className="font-semibold text-gray-800">{announcement.title}</h3>
                <p className="text-sm text-gray-600">{announcement.message}</p>
                <p className="text-xs text-gray-400 mt-1">
                  {new Date(announcement.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))
          ) : (
            <p className="text-gray-500 text-center py-8">No announcements yet</p>
          )}
        </div>
      </div>

      {/* Weekly Schedule */}
      {scheduledClasses.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Weekly Schedule</h3>
            <Calendar className="text-islamic-600" size={20} />
          </div>
          <div className="space-y-3">
            {scheduledClasses
              .sort((a, b) => {
                const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
                const dayComparison = dayOrder.indexOf(a.dayOfWeek) - dayOrder.indexOf(b.dayOfWeek);
                if (dayComparison !== 0) return dayComparison;
                return a.startTime.localeCompare(b.startTime);
              })
              .map(schedule => (
                <div key={schedule.id} className="flex items-center justify-between p-4 bg-islamic-50 rounded-lg border border-islamic-200">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-islamic-600 rounded-lg flex items-center justify-center">
                      <BookOpen className="text-white" size={20} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">{schedule.className}</h4>
                      <p className="text-sm text-gray-600">with {schedule.teacherName}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-islamic-700">{schedule.dayOfWeek}</p>
                    <p className="text-sm text-gray-600">{schedule.startTime} - {schedule.endTime}</p>
                    <p className="text-sm text-gray-600">{schedule.classroom}</p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color, subtitle }) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-islamic-600',
    purple: 'bg-purple-500',
    orange: 'bg-orange-500'
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-600 text-sm mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-800">{value}</p>
          <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
        </div>
        <div className={`${colorClasses[color]} p-3 rounded-lg`}>
          <Icon className="text-white" size={24} />
        </div>
      </div>
    </div>
  );
};

const InfoItem = ({ label, value }) => (
  <div className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
    <span className="text-sm text-gray-600">{label}</span>
    <span className="text-sm font-semibold text-gray-800">{value}</span>
  </div>
);

const getNotificationIcon = (type) => {
  const icons = {
    fee_overdue: <DollarSign className="text-red-600" size={20} />,
    exam: <Award className="text-blue-600" size={20} />,
    holiday: <Calendar className="text-green-600" size={20} />,
    general: <Bell className="text-gray-600" size={20} />
  };
  return icons[type] || icons.general;
};

export default StudentDashboard;
