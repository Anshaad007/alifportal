import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, query, where, orderBy } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { FileText, Download, Search, Calendar, Users, Award, TrendingUp, Eye, Filter, Printer, Mail } from 'lucide-react';

const TeacherReports = () => {
  const [teacherClasses, setTeacherClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [exams, setExams] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [reportPeriod, setReportPeriod] = useState('monthly');
  const [loading, setLoading] = useState(true);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showBulkReportModal, setShowBulkReportModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [reportData, setReportData] = useState(null);

  const reportPeriods = [
    { value: 'monthly', label: 'Monthly Report' },
    { value: 'quarterly', label: 'Quarterly Report' },
    { value: 'midterm', label: 'Mid-term Report' },
    { value: 'annual', label: 'Annual Report' }
  ];

  useEffect(() => {
    fetchTeacherData();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      fetchClassData();
    }
  }, [selectedClass]);

  const fetchTeacherData = async () => {
    try {
      // Mock teacher's assigned classes
      const mockClasses = [
        { 
          id: 'class1', 
          grade: 'Class 3', 
          section: 'A', 
          className: 'Primary Section',
          teacherId: 'teacher1',
          teacherName: 'Ahmed Khan',
          courseId: 'course1',
          courseName: 'Quran Basics',
          enrolledStudentIds: ['student1', 'student2', 'student3', 'student4', 'student5']
        },
        { 
          id: 'class2', 
          grade: 'Class 5', 
          section: 'B', 
          className: 'Primary Section',
          teacherId: 'teacher1',
          teacherName: 'Ahmed Khan',
          courseId: 'course2',
          courseName: 'Arabic Language',
          enrolledStudentIds: ['student6', 'student7', 'student8']
        }
      ];
      setTeacherClasses(mockClasses);

      // Fetch all students
      const studentSnap = await getDocs(collection(db, 'user'));
      const studentsData = studentSnap.docs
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

  const fetchClassData = async () => {
    if (!selectedClass) return;

    try {
      // Mock exams data
      const mockExams = [
        {
          id: 'exam1',
          classId: selectedClass.id,
          title: 'Quran Memorization Test',
          type: 'Monthly Test',
          maxMarks: 100,
          examDate: '2024-02-28',
          status: 'graded',
          results: {
            'student1': { marks: 85, grade: 'A' },
            'student2': { marks: 92, grade: 'A+' },
            'student3': { marks: 78, grade: 'B+' },
            'student4': { marks: 88, grade: 'A' },
            'student5': { marks: 73, grade: 'B' }
          }
        },
        {
          id: 'exam2',
          classId: selectedClass.id,
          title: 'Arabic Vocabulary Quiz',
          type: 'Quiz',
          maxMarks: 50,
          examDate: '2024-02-25',
          status: 'graded',
          results: {
            'student1': { marks: 45, grade: 'A' },
            'student2': { marks: 48, grade: 'A+' },
            'student3': { marks: 38, grade: 'B' },
            'student4': { marks: 42, grade: 'A-' },
            'student5': { marks: 35, grade: 'B-' }
          }
        }
      ];
      setExams(mockExams);

      // Mock attendance data
      const mockAttendance = [
        {
          studentId: 'student1',
          totalDays: 20,
          presentDays: 18,
          absentDays: 2,
          lateDays: 0,
          percentage: 90
        },
        {
          studentId: 'student2',
          totalDays: 20,
          presentDays: 19,
          absentDays: 1,
          lateDays: 0,
          percentage: 95
        },
        {
          studentId: 'student3',
          totalDays: 20,
          presentDays: 17,
          absentDays: 2,
          lateDays: 1,
          percentage: 85
        },
        {
          studentId: 'student4',
          totalDays: 20,
          presentDays: 18,
          absentDays: 1,
          lateDays: 1,
          percentage: 90
        },
        {
          studentId: 'student5',
          totalDays: 20,
          presentDays: 16,
          absentDays: 3,
          lateDays: 1,
          percentage: 80
        }
      ];
      setAttendance(mockAttendance);

    } catch (error) {
      console.error('Error fetching class data:', error);
    }
  };

  const generateStudentReport = (student) => {
    const studentExams = exams.filter(exam => exam.results[student.id]);
    const studentAttendance = attendance.find(att => att.studentId === student.id);
    
    const examResults = studentExams.map(exam => ({
      title: exam.title,
      type: exam.type,
      date: exam.examDate,
      maxMarks: exam.maxMarks,
      marks: exam.results[student.id]?.marks || 0,
      grade: exam.results[student.id]?.grade || 'F',
      percentage: Math.round((exam.results[student.id]?.marks || 0) / exam.maxMarks * 100)
    }));

    const totalMarks = examResults.reduce((sum, exam) => sum + exam.marks, 0);
    const totalMaxMarks = examResults.reduce((sum, exam) => sum + exam.maxMarks, 0);
    const overallPercentage = totalMaxMarks > 0 ? Math.round(totalMarks / totalMaxMarks * 100) : 0;
    const overallGrade = calculateGrade(overallPercentage);

    const report = {
      student: {
        name: student.name,
        email: student.email,
        grade: selectedClass.grade,
        section: selectedClass.section,
        course: selectedClass.courseName
      },
      period: reportPeriod,
      generatedDate: new Date().toLocaleDateString(),
      exams: examResults,
      attendance: studentAttendance || {
        totalDays: 0,
        presentDays: 0,
        absentDays: 0,
        lateDays: 0,
        percentage: 0
      },
      summary: {
        totalExams: examResults.length,
        totalMarks,
        totalMaxMarks,
        overallPercentage,
        overallGrade,
        attendancePercentage: studentAttendance?.percentage || 0
      },
      teacher: {
        name: 'Ahmed Khan',
        signature: 'A. Khan'
      }
    };

    setReportData(report);
    setShowReportModal(true);
  };

  const generateBulkReports = () => {
    const classStudents = students.filter(student => 
      selectedClass.enrolledStudentIds?.includes(student.id)
    );
    
    const reports = classStudents.map(student => {
      const studentExams = exams.filter(exam => exam.results[student.id]);
      const studentAttendance = attendance.find(att => att.studentId === student.id);
      
      const examResults = studentExams.map(exam => ({
        title: exam.title,
        type: exam.type,
        date: exam.examDate,
        maxMarks: exam.maxMarks,
        marks: exam.results[student.id]?.marks || 0,
        grade: exam.results[student.id]?.grade || 'F',
        percentage: Math.round((exam.results[student.id]?.marks || 0) / exam.maxMarks * 100)
      }));

      const totalMarks = examResults.reduce((sum, exam) => sum + exam.marks, 0);
      const totalMaxMarks = examResults.reduce((sum, exam) => sum + exam.maxMarks, 0);
      const overallPercentage = totalMaxMarks > 0 ? Math.round(totalMarks / totalMaxMarks * 100) : 0;
      const overallGrade = calculateGrade(overallPercentage);

      return {
        student: {
          name: student.name,
          email: student.email,
          grade: selectedClass.grade,
          section: selectedClass.section
        },
        summary: {
          totalExams: examResults.length,
          overallPercentage,
          overallGrade,
          attendancePercentage: studentAttendance?.percentage || 0
        }
      };
    });

    setReportData({ type: 'bulk', reports });
    setShowBulkReportModal(true);
  };

  const calculateGrade = (percentage) => {
    if (percentage >= 90) return 'A+';
    if (percentage >= 85) return 'A';
    if (percentage >= 80) return 'A-';
    if (percentage >= 75) return 'B+';
    if (percentage >= 70) return 'B';
    if (percentage >= 65) return 'B-';
    if (percentage >= 60) return 'C+';
    if (percentage >= 55) return 'C';
    if (percentage >= 50) return 'C-';
    return 'F';
  };

  const getGradeColor = (grade) => {
    const colors = {
      'A+': 'text-green-600 bg-green-100',
      'A': 'text-green-600 bg-green-100',
      'A-': 'text-green-600 bg-green-100',
      'B+': 'text-blue-600 bg-blue-100',
      'B': 'text-blue-600 bg-blue-100',
      'B-': 'text-blue-600 bg-blue-100',
      'C+': 'text-yellow-600 bg-yellow-100',
      'C': 'text-yellow-600 bg-yellow-100',
      'C-': 'text-yellow-600 bg-yellow-100',
      'F': 'text-red-600 bg-red-100'
    };
    return colors[grade] || 'text-gray-600 bg-gray-100';
  };

  const downloadReport = (format = 'pdf') => {
    // In a real implementation, this would generate and download a PDF
    alert(`Downloading report as ${format.toUpperCase()}...`);
  };

  const emailReport = () => {
    // In a real implementation, this would email the report
    alert('Sending report via email...');
  };

  const printReport = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const classStudents = selectedClass 
    ? students.filter(student => selectedClass.enrolledStudentIds?.includes(student.id))
    : [];

  const filteredStudents = classStudents.filter(student =>
    student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">Report Cards</h1>
            <p className="text-purple-100">Generate professional report cards for your students</p>
          </div>
        </div>
      </div>

      {/* Teacher's Classes */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">Select Class</h2>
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

      {selectedClass && (
        <>
          {/* Report Period Selection */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">
                Report Period: {selectedClass.grade} - {selectedClass.section}
              </h3>
              <div className="flex gap-2">
                <select
                  value={reportPeriod}
                  onChange={(e) => setReportPeriod(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  {reportPeriods.map(period => (
                    <option key={period.value} value={period.value}>{period.label}</option>
                  ))}
                </select>
                <button
                  onClick={generateBulkReports}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
                >
                  <Download size={16} />
                  Generate All Reports
                </button>
              </div>
            </div>

            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search students..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Students List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredStudents.map((student) => (
                <StudentCard 
                  key={student.id}
                  student={student}
                  onGenerateReport={() => generateStudentReport(student)}
                />
              ))}
              {filteredStudents.length === 0 && (
                <div className="col-span-full text-center py-8">
                  <Users className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No students found</h3>
                  <p className="mt-1 text-sm text-gray-500">Try adjusting your search</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Individual Report Modal */}
      {showReportModal && reportData && (
        <Modal 
          title={`Report Card - ${reportData.student.name}`} 
          onClose={() => setShowReportModal(false)}
          size="large"
        >
          <ReportCard report={reportData} />
          <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
            <button
              onClick={() => emailReport()}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
            >
              <Mail size={16} />
              Email
            </button>
            <button
              onClick={() => printReport()}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
            >
              <Printer size={16} />
              Print
            </button>
            <button
              onClick={() => downloadReport('pdf')}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
            >
              <Download size={16} />
              Download PDF
            </button>
          </div>
        </Modal>
      )}

      {/* Bulk Reports Modal */}
      {showBulkReportModal && reportData?.type === 'bulk' && (
        <Modal 
          title={`Bulk Reports - ${selectedClass.grade} - ${selectedClass.section}`} 
          onClose={() => setShowBulkReportModal(false)}
          size="large"
        >
          <BulkReports reports={reportData.reports} />
          <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
            <button
              onClick={() => downloadReport('pdf')}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
            >
              <Download size={16} />
              Download All PDFs
            </button>
          </div>
        </Modal>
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
        <FileText className="text-purple-600" size={20} />
      </div>
      {isSelected && (
        <span className="px-2 py-1 bg-purple-600 text-white text-xs rounded-full">Selected</span>
      )}
    </div>
    <h3 className="font-semibold text-gray-900 mb-1">{classData.grade} - {classData.section}</h3>
    <p className="text-sm text-gray-600">{classData.courseName}</p>
    <div className="flex items-center gap-1 mt-2 text-xs text-gray-500">
      <Users size={12} />
      {classData.enrolledStudentIds?.length || 0} students
    </div>
  </div>
);

const StudentCard = ({ student, onGenerateReport }) => (
  <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
    <div className="flex items-center gap-3 mb-3">
      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
        <Users className="text-gray-600" size={20} />
      </div>
      <div>
        <h4 className="font-semibold text-gray-900">{student.name}</h4>
        <p className="text-sm text-gray-500">{student.email}</p>
      </div>
    </div>
    <button
      onClick={onGenerateReport}
      className="w-full px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center justify-center gap-2"
    >
      <Eye size={16} />
      Generate Report
    </button>
  </div>
);

const ReportCard = ({ report }) => {
  const getGradeColor = (grade) => {
    const colors = {
      'A+': 'text-green-600 bg-green-100',
      'A': 'text-green-600 bg-green-100',
      'A-': 'text-green-600 bg-green-100',
      'B+': 'text-blue-600 bg-blue-100',
      'B': 'text-blue-600 bg-blue-100',
      'B-': 'text-blue-600 bg-blue-100',
      'C+': 'text-yellow-600 bg-yellow-100',
      'C': 'text-yellow-600 bg-yellow-100',
      'C-': 'text-yellow-600 bg-yellow-100',
      'F': 'text-red-600 bg-red-100'
    };
    return colors[grade] || 'text-gray-600 bg-gray-100';
  };

  return (
    <div className="space-y-6" id="report-content">
      {/* Report Header */}
      <div className="text-center border-b pb-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Alif Madrassa</h1>
        <h2 className="text-xl font-semibold text-gray-800 mb-1">Student Report Card</h2>
        <p className="text-sm text-gray-600">{report.period.charAt(0).toUpperCase() + report.period.slice(1)} Report</p>
      </div>

      {/* Student Information */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <h3 className="font-semibold text-gray-700 mb-2">Student Information</h3>
          <div className="space-y-1 text-sm">
            <p><strong>Name:</strong> {report.student.name}</p>
            <p><strong>Grade:</strong> {report.student.grade} - {report.student.section}</p>
            <p><strong>Course:</strong> {report.student.course}</p>
          </div>
        </div>
        <div>
          <h3 className="font-semibold text-gray-700 mb-2">Report Details</h3>
          <div className="space-y-1 text-sm">
            <p><strong>Period:</strong> {report.period.charAt(0).toUpperCase() + report.period.slice(1)}</p>
            <p><strong>Generated:</strong> {report.generatedDate}</p>
            <p><strong>Teacher:</strong> {report.teacher.name}</p>
          </div>
        </div>
      </div>

      {/* Academic Performance */}
      <div>
        <h3 className="font-semibold text-gray-700 mb-3">Academic Performance</h3>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-gray-300">
            <thead>
              <tr className="bg-gray-50">
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium">Exam</th>
                <th className="border border-gray-300 px-4 py-2 text-center text-sm font-medium">Type</th>
                <th className="border border-gray-300 px-4 py-2 text-center text-sm font-medium">Date</th>
                <th className="border border-gray-300 px-4 py-2 text-center text-sm font-medium">Marks</th>
                <th className="border border-gray-300 px-4 py-2 text-center text-sm font-medium">Grade</th>
              </tr>
            </thead>
            <tbody>
              {report.exams.map((exam, index) => (
                <tr key={index}>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{exam.title}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm text-center">{exam.type}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm text-center">{exam.date}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm text-center">{exam.marks}/{exam.maxMarks}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm text-center">
                    <span className={`px-2 py-1 text-xs rounded-full font-medium ${getGradeColor(exam.grade)}`}>
                      {exam.grade}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-50 p-4 rounded-lg">
          <h4 className="font-semibold text-gray-700 mb-2">Academic Summary</h4>
          <div className="space-y-1 text-sm">
            <p><strong>Total Exams:</strong> {report.summary.totalExams}</p>
            <p><strong>Total Marks:</strong> {report.summary.totalMarks}/{report.summary.totalMaxMarks}</p>
            <p><strong>Percentage:</strong> {report.summary.overallPercentage}%</p>
            <p><strong>Grade:</strong> 
              <span className={`ml-2 px-2 py-1 text-xs rounded-full font-medium ${getGradeColor(report.summary.overallGrade)}`}>
                {report.summary.overallGrade}
              </span>
            </p>
          </div>
        </div>
        <div className="bg-gray-50 p-4 rounded-lg">
          <h4 className="font-semibold text-gray-700 mb-2">Attendance Summary</h4>
          <div className="space-y-1 text-sm">
            <p><strong>Total Days:</strong> {report.attendance.totalDays}</p>
            <p><strong>Present:</strong> {report.attendance.presentDays}</p>
            <p><strong>Absent:</strong> {report.attendance.absentDays}</p>
            <p><strong>Percentage:</strong> {report.attendance.percentage}%</p>
          </div>
        </div>
      </div>

      {/* Teacher's Comments */}
      <div>
        <h3 className="font-semibold text-gray-700 mb-2">Teacher's Comments</h3>
        <div className="bg-gray-50 p-4 rounded-lg">
          <p className="text-sm text-gray-600 italic">
            {report.summary.overallPercentage >= 85 
              ? "Excellent performance! Keep up the great work."
              : report.summary.overallPercentage >= 70
              ? "Good progress. Continue to work hard."
              : report.summary.overallPercentage >= 50
              ? "Satisfactory performance. Room for improvement."
              : "Needs significant improvement. Additional support recommended."
            }
          </p>
        </div>
      </div>

      {/* Signature */}
      <div className="flex justify-between items-end pt-4 border-t">
        <div>
          <p className="text-sm text-gray-600">_________________________</p>
          <p className="text-sm font-medium">Parent's Signature</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-600">_________________________</p>
          <p className="text-sm font-medium">{report.teacher.signature}</p>
          <p className="text-xs text-gray-500">Class Teacher</p>
        </div>
      </div>
    </div>
  );
};

const BulkReports = ({ reports }) => {
  const getGradeColor = (grade) => {
    const colors = {
      'A+': 'text-green-600 bg-green-100',
      'A': 'text-green-600 bg-green-100',
      'A-': 'text-green-600 bg-green-100',
      'B+': 'text-blue-600 bg-blue-100',
      'B': 'text-blue-600 bg-blue-100',
      'B-': 'text-blue-600 bg-blue-100',
      'C+': 'text-yellow-600 bg-yellow-100',
      'C': 'text-yellow-600 bg-yellow-100',
      'C-': 'text-yellow-600 bg-yellow-100',
      'F': 'text-red-600 bg-red-100'
    };
    return colors[grade] || 'text-gray-600 bg-gray-100';
  };

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <strong>Summary:</strong> Generated {reports.length} report cards for this class.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-gray-300">
          <thead>
            <tr className="bg-gray-50">
              <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium">Student Name</th>
              <th className="border border-gray-300 px-4 py-2 text-center text-sm font-medium">Grade</th>
              <th className="border border-gray-300 px-4 py-2 text-center text-sm font-medium">Section</th>
              <th className="border border-gray-300 px-4 py-2 text-center text-sm font-medium">Exams</th>
              <th className="border border-gray-300 px-4 py-2 text-center text-sm font-medium">Percentage</th>
              <th className="border border-gray-300 px-4 py-2 text-center text-sm font-medium">Grade</th>
              <th className="border border-gray-300 px-4 py-2 text-center text-sm font-medium">Attendance</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report, index) => (
              <tr key={index}>
                <td className="border border-gray-300 px-4 py-2 text-sm font-medium">{report.student.name}</td>
                <td className="border border-gray-300 px-4 py-2 text-sm text-center">{report.student.grade}</td>
                <td className="border border-gray-300 px-4 py-2 text-sm text-center">{report.student.section}</td>
                <td className="border border-gray-300 px-4 py-2 text-sm text-center">{report.summary.totalExams}</td>
                <td className="border border-gray-300 px-4 py-2 text-sm text-center">{report.summary.overallPercentage}%</td>
                <td className="border border-gray-300 px-4 py-2 text-sm text-center">
                  <span className={`px-2 py-1 text-xs rounded-full font-medium ${getGradeColor(report.summary.overallGrade)}`}>
                    {report.summary.overallGrade}
                  </span>
                </td>
                <td className="border border-gray-300 px-4 py-2 text-sm text-center">{report.summary.attendancePercentage}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const Modal = ({ title, children, onClose, size = 'medium' }) => {
  const sizeClasses = {
    small: 'max-w-md',
    medium: 'max-w-2xl',
    large: 'max-w-4xl'
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className={`bg-white rounded-xl ${sizeClasses[size]} w-full max-h-[90vh] overflow-y-auto`}>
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
};

export default TeacherReports;
