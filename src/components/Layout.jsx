import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  Home, 
  BookOpen, 
  CreditCard, 
  Calendar, 
  FileText, 
  BarChart3, 
  Users, 
  Settings, 
  LogOut,
  Menu,
  X,
  Bell,
  Award,
  Clock,
  TrendingUp,
  DollarSign,
  Monitor
} from 'lucide-react';

const Layout = ({ children }) => {
  const { currentUser, userRole, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const studentNavItems = [
    { name: 'Dashboard', path: '/student/dashboard', icon: Home },
    { name: 'Online Exams', path: '/student/exams', icon: Monitor },
    { name: 'Fees & Subscription', path: '/student/fees', icon: CreditCard },
    { name: 'Attendance', path: '/student/attendance', icon: Calendar },
    { name: 'Exams & Marks', path: '/student/marks', icon: BarChart3 },
    { name: 'Reports', path: '/student/reports', icon: FileText },
  ];

  const adminNavItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: Home },
    { name: 'Students', path: '/admin/students', icon: Users },
    { name: 'Teachers', path: '/admin/teachers', icon: Users },
    { name: 'Classes', path: '/admin/classes', icon: Users },
    { name: 'Schedule', path: '/admin/schedule', icon: Calendar },
    { name: 'Attendance', path: '/admin/attendance', icon: Calendar },
    { name: 'Fees', path: '/admin/fees', icon: CreditCard },
    { name: 'Salary', path: '/admin/salary', icon: DollarSign },
    { name: 'Announcements', path: '/admin/announcements', icon: Bell },
  ];

  const teacherNavItems = [
    { name: 'Dashboard', path: '/teacher/dashboard', icon: Home },
    { name: 'Attendance', path: '/teacher/attendance', icon: Calendar },
    { name: 'Exams', path: '/teacher/exams', icon: Award },
    { name: 'Report Cards', path: '/teacher/reports', icon: FileText },
    { name: 'Announcements', path: '/teacher/announcements', icon: Bell },
    { name: 'Class Schedule', path: '/teacher/schedule', icon: Clock },
    { name: 'Class Management', path: '/teacher/lessons', icon: Users },
  ];

  const navItems = userRole === 'admin' ? adminNavItems : userRole === 'teacher' ? teacherNavItems : studentNavItems;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-islamic-50 via-white to-islamic-100">
      {/* Top Header */}
      <header className="bg-white shadow-md sticky top-0 z-40 border-b-2 border-islamic-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-islamic-50 transition-colors"
            >
              {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <h1 className="text-xl md:text-2xl font-bold text-islamic-700 font-display">
              Alif Madrassa
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 bg-islamic-50 px-4 py-2 rounded-lg">
              <div className="w-8 h-8 bg-islamic-600 text-white rounded-full flex items-center justify-center font-bold">
                {currentUser?.email?.[0]?.toUpperCase()}
              </div>
              <div className="text-sm">
                <p className="font-semibold text-gray-800">{currentUser?.email}</p>
                <p className="text-xs text-islamic-600 capitalize">{userRole}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Sidebar */}
        <aside
          className={`
            fixed lg:sticky top-16 left-0 h-[calc(100vh-4rem)] w-64 bg-white shadow-lg z-30
            transform transition-transform duration-300 ease-in-out
            ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          `}
        >
          <nav className="p-4 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`
                    flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200
                    ${isActive 
                      ? 'bg-islamic-600 text-white shadow-md' 
                      : 'text-gray-700 hover:bg-islamic-50 hover:text-islamic-700'
                    }
                  `}
                >
                  <Icon size={20} />
                  <span className="font-medium">{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Overlay for mobile */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className="flex-1 p-3 sm:p-4 lg:p-6 overflow-x-hidden">
          <div className="w-full h-full animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
