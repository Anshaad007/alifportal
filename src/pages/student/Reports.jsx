import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { 
  FileText, 
  Download, 
  Calendar, 
  TrendingUp, 
  Award, 
  BookOpen, 
  Target,
  BarChart3,
  Clock,
  CheckCircle,
  AlertCircle,
  Filter,
  Printer
} from 'lucide-react';
import { generateStudentReport } from '../../utils/pdfGenerator';

const StudentReports = () => {
  const { currentUser } = useAuth();
  const [studentData, setStudentData] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const [selectedReportType, setSelectedReportType] = useState('comprehensive');

  useEffect(() => {
    const fetchReportData = async () => {
      try {
        // Fetch student data
        const studentsRef = collection(db, 'students');
        const studentQuery = query(studentsRef, where('userId', '==', currentUser.uid));
        const studentSnap = await getDocs(studentQuery);
        
        if (!studentSnap.empty) {
          const student = { id: studentSnap.docs[0].id, ...studentSnap.docs[0].data() };
          setStudentData(student);

          // Fetch enrollments to get class info
          const enrollmentsRef = collection(db, 'enrollments');
          const enrollQuery = query(enrollmentsRef, where('studentId', '==', student.id));
          const enrollSnap = await getDocs(enrollQuery);
          const enrollments = enrollSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

          // Fetch attendance data
          const attendanceRef = collection(db, 'attendance');
          const attendanceQuery = query(
            attendanceRef, 
            where('studentId', '==', student.id),
            orderBy('date', 'desc')
          );
          const attendanceSnap = await getDocs(attendanceQuery);
          
          const attendanceByCourse = {};
          let totalAttendanceDays = 0;
          let totalPresentDays = 0;
          
          attendanceSnap.docs.forEach(doc => {
            const data = doc.data();
            const courseKey = data.courseName || data.courseId || 'General';
            
            if (!attendanceByCourse[courseKey]) {
              attendanceByCourse[courseKey] = {
                courseName: courseKey,
                totalClasses: 0,
                attended: 0,
                absent: 0,
                late: 0,
                leave: 0,
                percentage: 0,
                recentRecords: []
              };
            }
            
            attendanceByCourse[courseKey].totalClasses++;
            totalAttendanceDays++;
            
            if (data.status === 'present') {
              attendanceByCourse[courseKey].attended++;
              totalPresentDays++;
            } else if (data.status === 'absent') {
              attendanceByCourse[courseKey].absent++;
            } else if (data.status === 'late') {
              attendanceByCourse[courseKey].late++;
              totalPresentDays++; // Late counts as present
            } else if (data.status === 'leave') {
              attendanceByCourse[courseKey].leave++;
            }
            
            // Add recent records (last 5)
            if (attendanceByCourse[courseKey].recentRecords.length < 5) {
              attendanceByCourse[courseKey].recentRecords.push({
                date: data.date,
                status: data.status,
                checkInTime: data.checkInTime,
                checkOutTime: data.checkOutTime
              });
            }
          });

          // Calculate percentages
          Object.keys(attendanceByCourse).forEach(courseKey => {
            const courseData = attendanceByCourse[courseKey];
            courseData.percentage = courseData.totalClasses > 0 
              ? Math.round((courseData.attended / courseData.totalClasses) * 100) 
              : 0;
          });

          const attendance = Object.values(attendanceByCourse);
          const overallAttendancePercentage = totalAttendanceDays > 0 
            ? Math.round((totalPresentDays / totalAttendanceDays) * 100) 
            : 0;

          // Fetch exam results and marks
          const marksRef = collection(db, 'marks');
          const marksQuery = query(marksRef, where('studentId', '==', student.id));
          const marksSnap = await getDocs(marksQuery);
          
          const marks = marksSnap.docs.map(doc => {
            const data = doc.data();
            const total = (data.assignment || 0) + (data.quiz || 0) + (data.midExam || 0) + (data.finalExam || 0);
            const maxTotal = (data.maxAssignment || 100) + (data.maxQuiz || 100) + (data.maxMidExam || 100) + (data.maxFinalExam || 100);
            const percentage = maxTotal > 0 ? Math.round((total / maxTotal) * 100) : 0;
            
            const grade = percentage >= 95 ? 'A+' :
                         percentage >= 90 ? 'A' :
                         percentage >= 85 ? 'B+' :
                         percentage >= 80 ? 'B' :
                         percentage >= 75 ? 'C+' :
                         percentage >= 70 ? 'C' :
                         percentage >= 65 ? 'D+' :
                         percentage >= 60 ? 'D' : 'F';
            
            return {
              courseName: data.courseName || data.courseId || 'General',
              assignment: { marks: data.assignment || 0, max: data.maxAssignment || 100 },
              quiz: { marks: data.quiz || 0, max: data.maxQuiz || 100 },
              midExam: { marks: data.midExam || 0, max: data.maxMidExam || 100 },
              finalExam: { marks: data.finalExam || 0, max: data.maxFinalExam || 100 },
              total,
              maxTotal,
              percentage,
              grade,
              term: data.term || 'Not specified',
              examDate: data.examDate
            };
          });

          // Fetch exam submissions for online exams
          const examSubmissionsRef = collection(db, 'examSubmissions');
          const examSubmissionsQuery = query(
            examSubmissionsRef, 
            where('studentId', '==', student.id),
            orderBy('submittedAt', 'desc')
          );
          const examSubmissionsSnap = await getDocs(examSubmissionsQuery);
          
          const examSubmissions = examSubmissionsSnap.docs.map(doc => {
            const data = doc.data();
            return {
              examTitle: data.examTitle || 'Online Exam',
              examId: data.examId,
              score: data.score || 0,
              maxMarks: data.maxMarks || 100,
              percentage: data.maxMarks > 0 ? Math.round((data.score / data.maxMarks) * 100) : 0,
              submittedAt: data.submittedAt,
              timeTaken: data.timeTaken,
              totalQuestions: data.totalQuestions,
              attemptedQuestions: data.attemptedQuestions,
              correctAnswers: data.correctAnswers,
              status: data.submittedAt ? 'completed' : 'pending'
            };
          });

          // Fetch fees data
          const feesRef = collection(db, 'fees');
          const feesQuery = query(feesRef, where('studentId', '==', student.id));
          const feesSnap = await getDocs(feesQuery);
          
          const fees = feesSnap.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            dueDate: doc.data().dueDate ? new Date(doc.data().dueDate).toLocaleDateString() : 'Not set'
          }));

          const paidFees = fees.filter(f => f.status === 'paid');
          const pendingFees = fees.filter(f => f.status === 'pending');
          const overdueFees = fees.filter(f => f.status === 'overdue');
          const totalFeesPaid = paidFees.reduce((sum, fee) => sum + (fee.amount || 0), 0);
          const totalFeesPending = pendingFees.reduce((sum, fee) => sum + (fee.amount || 0), 0);

          // Calculate overall statistics
          const overallAverage = marks.length > 0 
            ? Math.round(marks.reduce((sum, mark) => sum + mark.percentage, 0) / marks.length)
            : 0;
          
          const examAverage = examSubmissions.length > 0
            ? Math.round(examSubmissions.reduce((sum, exam) => sum + exam.percentage, 0) / examSubmissions.length)
            : 0;

          setReportData({
            attendance,
            overallAttendancePercentage,
            marks,
            examSubmissions,
            fees: {
              total: fees,
              paid: paidFees,
              pending: pendingFees,
              overdue: overdueFees,
              totalPaid: totalFeesPaid,
              totalPending: totalFeesPending
            },
            statistics: {
              overallAverage,
              examAverage,
              totalClasses: attendance.length,
              totalExams: examSubmissions.length,
              totalFees: fees.length
            },
            enrollments,
            lastUpdated: new Date()
          });
        }
      } catch (error) {
        console.error('Error fetching report data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (currentUser) {
      fetchReportData();
    }
  }, [currentUser]);

  const getGradeColor = (grade) => {
    const colors = {
      'A+': 'bg-green-100 text-green-800',
      'A': 'bg-green-100 text-green-700',
      'B+': 'bg-blue-100 text-blue-800',
      'B': 'bg-blue-100 text-blue-700',
      'C+': 'bg-yellow-100 text-yellow-800',
      'C': 'bg-yellow-100 text-yellow-700',
      'D+': 'bg-orange-100 text-orange-800',
      'D': 'bg-orange-100 text-orange-700',
      'F': 'bg-red-100 text-red-800'
    };
    return colors[grade] || 'bg-gray-100 text-gray-800';
  };

  const getAttendanceStatusColor = (percentage) => {
    if (percentage >= 95) return 'text-green-600';
    if (percentage >= 85) return 'text-blue-600';
    if (percentage >= 75) return 'text-yellow-600';
    return 'text-red-600';
  };

  const handleDownloadReport = (type = 'comprehensive') => {
    if (studentData && reportData) {
      const reportContent = {
        student: {
          name: studentData.name || currentUser.email.split('@')[0],
          studentId: studentData.studentId || studentData.id,
          email: studentData.email || currentUser.email,
          class: reportData.enrollments[0]?.className || 'Not assigned',
          grade: reportData.enrollments[0]?.grade || 'Not assigned',
          section: reportData.enrollments[0]?.section || 'Not assigned',
          enrollmentDate: reportData.enrollments[0]?.enrollmentDate 
            ? new Date(reportData.enrollments[0].enrollmentDate).toLocaleDateString()
            : 'N/A'
        },
        statistics: reportData.statistics,
        attendance: reportData.attendance,
        overallAttendancePercentage: reportData.overallAttendancePercentage,
        marks: reportData.marks,
        examSubmissions: reportData.examSubmissions,
        fees: reportData.fees,
        generatedAt: new Date().toLocaleDateString()
      };

      generateStudentReport(reportContent, type);
    }
  };

  const handlePrintReport = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-islamic-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Generating comprehensive report...</p>
        </div>
      </div>
    );
  }

  if (!reportData) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-sm font-medium text-gray-900 mb-2">No Report Data</h3>
          <p className="text-sm text-gray-500">Unable to generate your academic report</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-islamic-600 to-islamic-700 text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-2 font-display">Academic Reports</h1>
            <p className="text-islamic-100">Comprehensive academic performance and progress reports</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrintReport}
              className="bg-white/20 backdrop-blur-sm text-white px-4 py-2 rounded-lg hover:bg-white/30 transition-colors flex items-center gap-2"
            >
              <Printer size={16} />
              Print
            </button>
            <button
              onClick={() => handleDownloadReport('comprehensive')}
              className="bg-white text-islamic-600 px-4 py-2 rounded-lg hover:bg-islamic-50 transition-colors flex items-center gap-2 font-semibold"
            >
              <Download size={16} />
              Download Report
            </button>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-6 shadow-md">
          <div className="flex items-center">
            <div className="bg-green-500 p-3 rounded-lg">
              <TrendingUp className="text-white" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Overall Average</p>
              <p className="text-2xl font-bold text-gray-900">{reportData.statistics.overallAverage}%</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl p-6 shadow-md">
          <div className="flex items-center">
            <div className="bg-blue-500 p-3 rounded-lg">
              <Calendar className="text-white" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Attendance</p>
              <p className={`text-2xl font-bold ${getAttendanceStatusColor(reportData.overallAttendancePercentage)}`}>
                {reportData.overallAttendancePercentage}%
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl p-6 shadow-md">
          <div className="flex items-center">
            <div className="bg-islamic-600 p-3 rounded-lg">
              <Award className="text-white" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Classes</p>
              <p className="text-2xl font-bold text-gray-900">{reportData.statistics.totalClasses}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl p-6 shadow-md">
          <div className="flex items-center">
            <div className="bg-purple-500 p-3 rounded-lg">
              <Target className="text-white" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Exams Taken</p>
              <p className="text-2xl font-bold text-gray-900">{reportData.statistics.totalExams}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Student Information */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <FileText size={20} />
          Student Information
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-gray-600">Student Name</p>
            <p className="font-semibold text-gray-800">{studentData?.name || currentUser.email.split('@')[0]}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Student ID</p>
            <p className="font-semibold text-gray-800">{studentData?.studentId || studentData?.id}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Email</p>
            <p className="font-semibold text-gray-800">{studentData?.email || currentUser.email}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Class</p>
            <p className="font-semibold text-gray-800">
              {reportData.enrollments[0]?.className || 'Not assigned'}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Grade & Section</p>
            <p className="font-semibold text-gray-800">
              {reportData.enrollments[0]?.grade || 'N/A'} {reportData.enrollments[0]?.section || ''}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Enrollment Date</p>
            <p className="font-semibold text-gray-800">
              {reportData.enrollments[0]?.enrollmentDate 
                ? new Date(reportData.enrollments[0].enrollmentDate).toLocaleDateString()
                : 'N/A'
              }
            </p>
          </div>
        </div>
      </div>

      {/* Attendance Report */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Calendar size={20} />
            Attendance Report
          </h2>
          <p className="text-sm text-gray-600 mt-1">Your attendance across all classes</p>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Class</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Present</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Absent</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Late</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Leave</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Percentage</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {reportData.attendance.map((att, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {att.courseName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-900">
                    {att.totalClasses}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-900">
                    {att.attended}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-900">
                    {att.absent}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-900">
                    {att.late}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-900">
                    {att.leave}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                    <span className={`font-semibold ${getAttendanceStatusColor(att.percentage)}`}>
                      {att.percentage}%
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                    {att.percentage >= 75 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                        <CheckCircle size={12} />
                        Good
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs">
                        <AlertCircle size={12} />
                        Poor
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Academic Performance */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <BarChart3 size={20} />
            Academic Performance
          </h2>
          <p className="text-sm text-gray-600 mt-1">Your marks and grades across all assessments</p>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Course</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Assignment</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Quiz</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Mid Exam</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Final Exam</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Percentage</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Grade</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {reportData.marks.map((mark, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {mark.courseName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-900">
                    {mark.assignment.marks}/{mark.assignment.max}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-900">
                    {mark.quiz.marks}/{mark.quiz.max}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-900">
                    {mark.midExam.marks}/{mark.midExam.max}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-900">
                    {mark.finalExam.marks}/{mark.finalExam.max}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center font-semibold text-gray-900">
                    {mark.total}/{mark.maxTotal}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center font-semibold text-gray-900">
                    {mark.percentage}%
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${getGradeColor(mark.grade)}`}>
                      {mark.grade}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Online Exam Results */}
      {reportData.examSubmissions.length > 0 && (
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <Target size={20} />
              Online Exam Results
            </h2>
            <p className="text-sm text-gray-600 mt-1">Your performance in online examinations</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Exam</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Score</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Percentage</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Questions</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Time Taken</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {reportData.examSubmissions.map((exam, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {exam.examTitle}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-center font-semibold text-gray-900">
                      {exam.score}/{exam.maxMarks}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                      <span className={`font-semibold ${exam.percentage >= 70 ? 'text-green-600' : exam.percentage >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                        {exam.percentage}%
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-900">
                      {exam.attemptedQuestions}/{exam.totalQuestions}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-900">
                      {Math.floor(exam.timeTaken / 60)}m {exam.timeTaken % 60}s
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-900">
                      {exam.submittedAt ? new Date(exam.submittedAt.toDate()).toLocaleDateString() : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Fee Summary */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Award size={20} />
            Fee Summary
          </h2>
          <p className="text-sm text-gray-600 mt-1">Your fee payment status and history</p>
        </div>
        
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <p className="text-sm text-green-600 font-medium">Paid Fees</p>
              <p className="text-2xl font-bold text-green-800">${reportData.fees.totalPaid}</p>
              <p className="text-xs text-green-600">{reportData.fees.paid.length} payments</p>
            </div>
            <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
              <p className="text-sm text-yellow-600 font-medium">Pending Fees</p>
              <p className="text-2xl font-bold text-yellow-800">${reportData.fees.totalPending}</p>
              <p className="text-xs text-yellow-600">{reportData.fees.pending.length} pending</p>
            </div>
            <div className="bg-red-50 p-4 rounded-lg border border-red-200">
              <p className="text-sm text-red-600 font-medium">Overdue Fees</p>
              <p className="text-2xl font-bold text-red-800">
                ${reportData.fees.overdue.reduce((sum, fee) => sum + (fee.amount || 0), 0)}
              </p>
              <p className="text-xs text-red-600">{reportData.fees.overdue.length} overdue</p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-600 font-medium">Total Fees</p>
              <p className="text-2xl font-bold text-blue-800">
                ${reportData.fees.totalPaid + reportData.fees.totalPending}
              </p>
              <p className="text-xs text-blue-600">{reportData.fees.total.length} total fees</p>
            </div>
          </div>
        </div>
      </div>

      {/* Report Footer */}
      <div className="bg-gray-50 rounded-xl p-6 text-center">
        <p className="text-sm text-gray-600">
          Report generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}
        </p>
        <p className="text-xs text-gray-500 mt-2">
          Alif Online Moral Madrassa - Official Academic Report System
        </p>
      </div>
    </div>
  );
};

export default StudentReports;
