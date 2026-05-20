import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { Users, BookOpen, CreditCard, TrendingUp, Calendar, Clock, UserPlus, DollarSign } from 'lucide-react';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { useNavigate } from 'react-router-dom';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalRevenue: 0,
    activeSubscriptions: 0,
    pendingFees: 0,
    monthlyRevenue: 0
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Get students from user collection with role 'student'
        const studentsSnap = await getDocs(collection(db, 'user'));
        const students = studentsSnap.docs.filter(doc => doc.data().role === 'student');
        const activeStudents = students.filter(doc => doc.data().status === 'active');
        
        // Get payments
        const paymentsSnap = await getDocs(collection(db, 'payments'));
        const totalRevenue = paymentsSnap.docs.reduce((sum, doc) => sum + (doc.data().amount || 0), 0);
        
        // Calculate monthly revenue (current month)
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();
        const monthlyRevenue = paymentsSnap.docs
          .filter(doc => {
            const paymentDate = doc.data().date?.toDate();
            return paymentDate && paymentDate.getMonth() === currentMonth && paymentDate.getFullYear() === currentYear;
          })
          .reduce((sum, doc) => sum + (doc.data().amount || 0), 0);

        // Get recent activity (mock data for now)
        const activity = [
          { text: `New student registered: ${students[students.length - 1]?.data().name || 'Unknown'}`, time: '2 hours ago', type: 'student' },
          { text: `Payment of ₹${paymentsSnap.docs[paymentsSnap.docs.length - 1]?.data().amount || 0} received`, time: '3 hours ago', type: 'payment' },
          { text: `New class schedule created`, time: '5 hours ago', type: 'schedule' },
        ];

        setStats({
          totalStudents: students.length,
          totalRevenue,
          activeSubscriptions: activeStudents.length,
          pendingFees: students.length - activeStudents.length,
          monthlyRevenue
        });
        setRecentActivity(activity);
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const revenueChartData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [{
      label: 'Revenue (₹)',
      data: [5000, 7500, 12000, 15000, 18000, stats.monthlyRevenue || 22000],
      borderColor: '#16a34a',
      backgroundColor: 'rgba(22, 163, 74, 0.1)',
      fill: true,
      tension: 0.4
    }]
  };

  const studentStatusData = {
    labels: ['Active', 'Inactive'],
    datasets: [{
      data: [stats.activeSubscriptions, stats.pendingFees],
      backgroundColor: ['#16a34a', '#ef4444'],
      borderWidth: 0
    }]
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
      <div className="bg-gradient-to-r from-islamic-600 to-islamic-700 text-white rounded-2xl p-6 md:p-8 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-2 font-display">Admin Dashboard</h1>
            <p className="text-islamic-100">Manage your madrassa portal efficiently</p>
          </div>
          <div className="text-right">
            <p className="text-islamic-100 text-sm">Today's Date</p>
            <p className="text-xl font-semibold">{new Date().toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard 
          title="Total Students" 
          value={stats.totalStudents} 
          icon={Users} 
          color="blue" 
          trend="+12%"
        />
        <StatCard 
          title="Active Students" 
          value={stats.activeSubscriptions} 
          icon={TrendingUp} 
          color="green" 
          trend="+8%"
        />
        <StatCard 
          title="Total Revenue" 
          value={`₹${stats.totalRevenue.toLocaleString()}`} 
          icon={DollarSign} 
          color="green" 
        />
        <StatCard 
          title="Monthly Revenue" 
          value={`₹${stats.monthlyRevenue.toLocaleString()}`} 
          icon={DollarSign} 
          color="orange" 
          trend="+15%"
        />
        <StatCard 
          title="Pending Fees" 
          value={stats.pendingFees} 
          icon={Calendar} 
          color="red" 
          trend="-5%"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Revenue Trend</h2>
          <div className="h-64">
            <Line 
              data={revenueChartData} 
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { 
                  legend: { display: false },
                  tooltip: {
                    callbacks: {
                      label: function(context) {
                        return `Revenue: ₹${context.parsed.y.toLocaleString()}`;
                      }
                    }
                  }
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: {
                      callback: function(value) {
                        return '₹' + value.toLocaleString();
                      }
                    }
                  }
                }
              }} 
            />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Student Status</h2>
          <div className="h-64 flex items-center justify-center">
            <div className="relative">
              <Doughnut 
                data={studentStatusData} 
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom'
                    },
                    tooltip: {
                      callbacks: {
                        label: function(context) {
                          const total = context.dataset.data.reduce((a, b) => a + b, 0);
                          const percentage = ((context.parsed / total) * 100).toFixed(1);
                          return `${context.label}: ${context.parsed} (${percentage}%)`;
                        }
                      }
                    }
                  }
                }} 
              />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                  <p className="text-2xl font-bold text-gray-800">{stats.totalStudents}</p>
                  <p className="text-sm text-gray-600">Total Students</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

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
            {recentActivity.length === 0 && (
              <p className="text-gray-500 text-center py-4">No recent activity</p>
            )}
          </div>
          <button className="mt-4 text-islamic-600 hover:text-islamic-700 text-sm font-medium">
            View All Activity →
          </button>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color, trend }) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-islamic-600',
    purple: 'bg-purple-500',
    orange: 'bg-orange-500',
    emerald: 'bg-emerald-500',
    red: 'bg-red-500'
  };

  const trendColor = trend?.startsWith('+') ? 'text-green-600' : trend?.startsWith('-') ? 'text-red-600' : 'text-gray-600';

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
          <span className="text-xs text-gray-500">vs last month</span>
        </div>
      )}
    </div>
  );
};

const ActivityItem = ({ text, time, type }) => {
  const getIcon = () => {
    switch (type) {
      case 'student':
        return <UserPlus className="text-blue-500" size={16} />;
      case 'payment':
        return <CreditCard className="text-green-500" size={16} />;
      case 'course':
        return <BookOpen className="text-purple-500" size={16} />;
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

export default AdminDashboard;
