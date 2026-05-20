import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';

// Student Pages
import StudentDashboard from './pages/student/Dashboard';
import StudentFees from './pages/student/Fees';
import StudentAttendance from './pages/student/Attendance';
import StudentMarks from './pages/student/Marks';
import StudentReports from './pages/student/Reports';
import StudentExams from './pages/student/Exams';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import StudentsManagement from './pages/admin/Students';
import AttendanceManagement from './pages/admin/Attendance';
import TeachersManagement from './pages/admin/Teachers';
import ScheduleManagement from './pages/admin/Schedule';
import ClassesManagement from './pages/admin/Classes';
import FeesManagement from './pages/admin/Fees';
import AdminAnnouncements from './pages/admin/Announcements';
import SalaryManagement from './pages/admin/Salary';

// Teacher Pages
import TeacherDashboard from './pages/teacher/Dashboard';
import TeacherAttendance from './pages/teacher/Attendance';
import TeacherClassManagement from './pages/teacher/ClassManagement';
import TeacherExams from './pages/teacher/Exams';
import TeacherReports from './pages/teacher/Reports';
import TeacherAnnouncements from './pages/teacher/Announcements';
import TeacherSchedule from './pages/teacher/Schedule';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          {/* Student Routes */}
          <Route path="/student/*" element={
            <ProtectedRoute allowedRoles={['student']}>
              <Layout>
                <Routes>
                  <Route path="dashboard" element={<StudentDashboard />} />
                  <Route path="exams" element={<StudentExams />} />
                  <Route path="fees" element={<StudentFees />} />
                  <Route path="attendance" element={<StudentAttendance />} />
                  <Route path="marks" element={<StudentMarks />} />
                  <Route path="reports" element={<StudentReports />} />
                  <Route path="*" element={<Navigate to="/student/dashboard" />} />
                </Routes>
              </Layout>
            </ProtectedRoute>
          } />

          {/* Admin Routes */}
          <Route path="/admin/*" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <Routes>
                  <Route path="dashboard" element={<AdminDashboard />} />
                  <Route path="students" element={<StudentsManagement />} />
                  <Route path="teachers" element={<TeachersManagement />} />
                  <Route path="classes" element={<ClassesManagement />} />
                  <Route path="schedule" element={<ScheduleManagement />} />
                  <Route path="attendance" element={<AttendanceManagement />} />
                  <Route path="fees" element={<FeesManagement />} />
                  <Route path="salary" element={<SalaryManagement />} />
                  <Route path="announcements" element={<AdminAnnouncements />} />
                  <Route path="*" element={<Navigate to="/admin/dashboard" />} />
                </Routes>
              </Layout>
            </ProtectedRoute>
          } />

          {/* Teacher Routes */}
          <Route path="/teacher/*" element={
            <ProtectedRoute allowedRoles={['teacher']}>
              <Layout>
                <Routes>
                  <Route path="dashboard" element={<TeacherDashboard />} />
                  <Route path="attendance" element={<TeacherAttendance />} />
                  <Route path="exams" element={<TeacherExams />} />
                  <Route path="reports" element={<TeacherReports />} />
                  <Route path="announcements" element={<TeacherAnnouncements />} />
                  <Route path="schedule" element={<TeacherSchedule />} />
                  <Route path="lessons" element={<TeacherClassManagement />} />
                  <Route path="*" element={<Navigate to="/teacher/dashboard" />} />
                </Routes>
              </Layout>
            </ProtectedRoute>
          } />

          {/* Default Route */}
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/unauthorized" element={
            <div className="min-h-screen flex items-center justify-center bg-gray-100">
              <div className="text-center">
                <h1 className="text-4xl font-bold text-red-600 mb-4">Unauthorized</h1>
                <p className="text-gray-600 mb-4">You don't have permission to access this page.</p>
                <a href="/login" className="text-islamic-600 hover:underline">Go to Login</a>
              </div>
            </div>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
