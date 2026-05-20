import React, { useState, useEffect, useRef } from 'react';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { BarChart3, Award, TrendingUp, BookOpen, Calendar, Filter, Star, AlertCircle } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const StudentMarks = () => {
  const { currentUser } = useAuth();
  const [marksData, setMarksData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTerm, setSelectedTerm] = useState('all');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [showDetailedView, setShowDetailedView] = useState(false);
  const [selectedExamDetails, setSelectedExamDetails] = useState(null);
  const chartRef = useRef(null);

  useEffect(() => {
    const fetchMarks = async () => {
      try {
        const studentsRef = collection(db, 'students');
        const studentQuery = query(studentsRef, where('userId', '==', currentUser.uid));
        const studentSnap = await getDocs(studentQuery);
        
        if (!studentSnap.empty) {
          const studentId = studentSnap.docs[0].id;
          
          // Fetch marks
          const marksRef = collection(db, 'marks');
          const marksQuery = query(
            marksRef, 
            where('studentId', '==', studentId),
            orderBy('date', 'desc')
          );
          const marksSnap = await getDocs(marksQuery);
          
          setMarksData(marksSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        }
      } catch (error) {
        console.error('Error fetching marks:', error);
      } finally {
        setLoading(false);
      }
    };

    if (currentUser) {
      fetchMarks();
    }
  }, [currentUser]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-islamic-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading marks...</p>
        </div>
      </div>
    );
  }

  const calculateGrade = (percentage) => {
    if (percentage >= 90) return 'A+';
    if (percentage >= 80) return 'A';
    if (percentage >= 70) return 'B+';
    if (percentage >= 60) return 'B';
    if (percentage >= 50) return 'C';
    return 'D';
  };

  const calculateTotal = (mark) => {
    return (mark.assignment || 0) + (mark.quiz || 0) + (mark.midExam || 0) + (mark.finalExam || 0);
  };

  const chartData = {
    labels: marksData.map(m => m.courseName || m.courseId),
    datasets: [{
      label: 'Total Marks',
      data: marksData.map(calculateTotal),
      backgroundColor: '#16a34a',
    }]
  };

  const overallAverage = marksData.length > 0 
    ? Math.round(marksData.reduce((sum, m) => sum + calculateTotal(m), 0) / marksData.length)
    : 0;

  return (
    <div className="space-y-6 px-2 sm:px-4 pb-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-islamic-600 to-islamic-700 text-white rounded-2xl p-4 sm:p-6 shadow-lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold mb-1 sm:mb-2">My Grades</h1>
            <p className="text-sm sm:text-base text-islamic-100">Track your academic performance and exam results</p>
          </div>
          <div className="flex items-center gap-2">
            <Award size={20} />
            <span className="font-medium">Student Portal</span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-4 sm:p-6 shadow-md">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-600 text-sm mb-1">Overall Average</p>
              <p className="text-2xl sm:text-3xl font-bold text-islamic-700">{overallAverage}%</p>
              <p className="text-sm text-gray-600 mt-1">Grade: {calculateGrade(overallAverage)}</p>
            </div>
            <div className="bg-islamic-600 p-3 rounded-lg">
              <TrendingUp className="text-white" size={24} />
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl p-4 sm:p-6 shadow-md">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-600 text-sm mb-1">Classes</p>
              <p className="text-2xl sm:text-3xl font-bold text-gray-800">{marksData.length}</p>
            </div>
            <div className="bg-blue-500 p-3 rounded-lg">
              <BarChart3 className="text-white" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 sm:p-6 shadow-md">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-600 text-sm mb-1">Best Performance</p>
              <p className="text-2xl sm:text-3xl font-bold text-green-600">
                {marksData.length > 0 ? Math.max(...marksData.map(calculateTotal)) : 0}%
              </p>
            </div>
            <div className="bg-green-500 p-3 rounded-lg">
              <Award className="text-white" size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-md p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex items-center gap-2">
            <Filter size={20} className="text-gray-400" />
            <span className="font-medium text-gray-700">Filters:</span>
          </div>
          <select
            value={selectedTerm}
            onChange={(e) => setSelectedTerm(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="all">All Terms</option>
            <option value="term1">Term 1</option>
            <option value="term2">Term 2</option>
            <option value="term3">Term 3</option>
          </select>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="all">All Subjects</option>
            {marksData.map(mark => (
              <option key={mark.courseId} value={mark.courseId}>
                {mark.courseName || mark.courseId}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="bg-white rounded-xl shadow-md p-4 sm:p-6">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Performance Overview</h2>
          <div className="h-64">
            <Bar 
              ref={chartRef}
              key={`performance-chart-${marksData.length}`}
              data={chartData} 
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  y: {
                    beginAtZero: true,
                    max: 100
                  }
                },
                plugins: {
                  legend: {
                    display: false
                  }
                }
              }} 
            />
          </div>
        </div>

        {/* Course-wise breakdown */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-md p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Course Grades</h2>
            <button
              onClick={() => setShowDetailedView(!showDetailedView)}
              className="text-sm text-islamic-600 hover:text-islamic-800 font-medium"
            >
              {showDetailedView ? 'Simple View' : 'Detailed View'}
            </button>
          </div>
          {marksData.length === 0 ? (
            <div className="text-center py-8">
              <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No grades yet</h3>
              <p className="mt-1 text-sm text-gray-500">Your grades will appear here once teachers add them</p>
            </div>
          ) : (
            <div className="space-y-4">
              {marksData.map((mark) => {
                const total = calculateTotal(mark);
                const grade = calculateGrade(total);
                
                return (
                  <div key={mark.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-gray-800">{mark.courseName || mark.courseId}</h3>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-gray-900">{total}%</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          grade === 'A+' || grade === 'A' ? 'bg-green-100 text-green-800' :
                          grade === 'B+' || grade === 'B' ? 'bg-blue-100 text-blue-800' :
                          grade === 'C' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {grade}
                        </span>
                      </div>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden mb-2">
                      <div
                        className={`h-full transition-all ${
                          total >= 80 ? 'bg-green-500' :
                          total >= 60 ? 'bg-blue-500' :
                          total >= 50 ? 'bg-yellow-500' :
                          'bg-red-500'
                        }`}
                        style={{ width: `${total}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm text-gray-600">
                      <div>Assignment: {mark.assignment || 0}</div>
                      <div>Quiz: {mark.quiz || 0}</div>
                      <div>Mid: {mark.midExam || 0}</div>
                      <div>Final: {mark.finalExam || 0}</div>
                    </div>
                    {showDetailedView && (
                      <button
                        onClick={() => setSelectedExamDetails(mark)}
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

      {/* Detailed Exam Modal */}
      {selectedExamDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900">{selectedExamDetails.courseName || selectedExamDetails.courseId}</h2>
                <button
                  onClick={() => setSelectedExamDetails(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <p className="text-sm text-blue-600 font-medium">Assignment</p>
                    <p className="text-2xl font-bold text-blue-900">{selectedExamDetails.assignment || 0}%</p>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg">
                    <p className="text-sm text-green-600 font-medium">Quiz</p>
                    <p className="text-2xl font-bold text-green-900">{selectedExamDetails.quiz || 0}%</p>
                  </div>
                  <div className="bg-yellow-50 p-4 rounded-lg">
                    <p className="text-sm text-yellow-600 font-medium">Mid Exam</p>
                    <p className="text-2xl font-bold text-yellow-900">{selectedExamDetails.midExam || 0}%</p>
                  </div>
                  <div className="bg-purple-50 p-4 rounded-lg">
                    <p className="text-sm text-purple-600 font-medium">Final Exam</p>
                    <p className="text-2xl font-bold text-purple-900">{selectedExamDetails.finalExam || 0}%</p>
                  </div>
                </div>
                
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-semibold text-gray-900">Total Score</span>
                    <span className="text-2xl font-bold text-islamic-700">{calculateTotal(selectedExamDetails)}%</span>
                  </div>
                  <div className="mt-2">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                      calculateGrade(calculateTotal(selectedExamDetails)) === 'A+' || calculateGrade(calculateTotal(selectedExamDetails)) === 'A' ? 'bg-green-100 text-green-800' :
                      calculateGrade(calculateTotal(selectedExamDetails)) === 'B+' || calculateGrade(calculateTotal(selectedExamDetails)) === 'B' ? 'bg-blue-100 text-blue-800' :
                      calculateGrade(calculateTotal(selectedExamDetails)) === 'C' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      <Star size={16} className="mr-1" />
                      Grade: {calculateGrade(calculateTotal(selectedExamDetails))}
                    </span>
                  </div>
                </div>

                {selectedExamDetails.feedback && (
                  <div className="bg-islamic-50 p-4 rounded-lg">
                    <p className="text-sm font-medium text-islamic-800 mb-2">Teacher's Feedback</p>
                    <p className="text-islamic-700">{selectedExamDetails.feedback}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentMarks;
