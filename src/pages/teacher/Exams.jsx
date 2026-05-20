import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, addDoc, updateDoc, query, where, orderBy, deleteDoc, getDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Award, Plus, Search, Edit, Trash2, Eye, Calendar, Clock, Users, FileText, Filter, Download, AlertCircle, CheckCircle, Play, Square, Monitor, Timer } from 'lucide-react';

const TeacherExams = () => {
  const { currentUser } = useAuth();
  const [teacherClasses, setTeacherClasses] = useState([]);
  const [exams, setExams] = useState([]);
  const [students, setStudents] = useState([]);
  const [examSubmissions, setExamSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [showQuestionsModal, setShowQuestionsModal] = useState(false);
  const [showSubmissionsModal, setShowSubmissionsModal] = useState(false);
  const [selectedExam, setSelectedExam] = useState(null);
  const [examResults, setExamResults] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [examMode, setExamMode] = useState('offline'); // 'offline' or 'online'
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'quiz',
    maxMarks: 100,
    duration: 60,
    examDate: '',
    startTime: '',
    endTime: '',
    instructions: '',
    status: 'draft',
    isOnline: false,
    questions: [],
    classId: '',
    className: '',
    selectedStudents: []
  });

  const examTypes = ['Quiz', 'Monthly Test', 'Mid-term', 'Final Exam', 'Assignment'];
  const statusOptions = ['draft', 'scheduled', 'in-progress', 'completed', 'graded'];

  useEffect(() => {
    fetchTeacherData();
  }, []);

  // Cleanup stale state when component mounts
  useEffect(() => {
    return () => {
      setSelectedExam(null);
      setShowCreateModal(false);
      setShowQuestionsModal(false);
      setShowSubmissionsModal(false);
    };
  }, []);

  useEffect(() => {
    if (selectedClass) {
      fetchExamsForClass();
    }
  }, [selectedClass]);

  useEffect(() => {
    filterExams();
  }, [searchTerm, filterStatus, exams]);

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

  const fetchExamsForClass = async () => {
    if (!selectedClass) return;

    try {
      // Fetch real exams from Firestore using className for consistency
      const examsQuery = query(
        collection(db, 'exams'),
        where('className', '==', `${selectedClass.grade} - ${selectedClass.section}`)
      );
      
      const examsSnap = await getDocs(examsQuery);
      const examsData = examsSnap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      }))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); // Sort client-side
      
      console.log('Fetched exams:', examsData); // Debug log
      console.log('Searching for className:', `${selectedClass.grade} - ${selectedClass.section}`); // Debug log
      setExams(examsData);

    } catch (error) {
      console.error('Error fetching exams:', error);
      // Fallback to mock data if Firestore fails
      const mockExams = [
        {
          id: 'exam1',
          className: `${selectedClass.grade} - ${selectedClass.section}`,
          title: 'Quran Memorization Test',
          description: 'Test Surah Al-Fatiha and last 10 Surahs',
          type: 'Monthly Test',
          maxMarks: 100,
          duration: 60,
          examDate: '2024-02-28',
          startTime: '09:00 AM',
          endTime: '10:00 AM',
          instructions: 'Bring your Quran and prayer mat',
          status: 'scheduled',
          createdBy: 'teacher1',
          createdAt: new Date('2024-02-20'),
          results: {}
        },
        {
          id: 'exam2',
          className: `${selectedClass.grade} - ${selectedClass.section}`,
          title: 'Arabic Vocabulary Quiz',
          description: 'Basic Arabic words and meanings',
          type: 'Quiz',
          maxMarks: 50,
          duration: 30,
          examDate: '2024-02-25',
          startTime: '10:30 AM',
          endTime: '11:00 AM',
          instructions: 'No calculators allowed',
          status: 'completed',
          createdBy: 'teacher1',
          createdAt: new Date('2024-02-22'),
          results: {
            'student1': { marks: 45, grade: 'A', submittedAt: new Date('2024-02-25') },
            'student2': { marks: 38, grade: 'B', submittedAt: new Date('2024-02-25') },
            'student3': { marks: 42, grade: 'A-', submittedAt: new Date('2024-02-25') }
          }
        }
      ];
      setExams(mockExams);
    }
  };

  const filterExams = () => {
    let filtered = exams;

    if (searchTerm) {
      filtered = filtered.filter(exam => 
        exam.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        exam.type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        exam.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterStatus) {
      filtered = filtered.filter(exam => exam.status === filterStatus);
    }

    return filtered;
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    try {
      const newExam = {
        ...formData,
        classId: formData.classId,
        className: formData.className,
        createdBy: currentUser.uid,
        createdAt: new Date(),
        results: {},
        isOnline: formData.isOnline || false,
        questions: formData.questions || [],
        selectedStudents: formData.selectedStudents || [], // Add selected students
        examScope: formData.selectedStudents && formData.selectedStudents.length > 0 ? 'selected' : 'all'
      };
      
      const docRef = await addDoc(collection(db, 'exams'), newExam);
      console.log('Exam created with ID:', docRef.id);
      
      setShowCreateModal(false);
      resetForm();
      setSelectedExam(null); // Clear selected exam
      await fetchExamsForClass(); // Refresh the exam list
      alert('Exam created successfully!');
    } catch (error) {
      console.error('Error creating exam:', error);
      alert('Error creating exam. Please try again.');
    }
  };

  const handleUpdateExam = async (e) => {
    e.preventDefault();
    try {
      // Validate selected exam exists
      if (!selectedExam || !selectedExam.id) {
        alert('No exam selected for update. Please select an exam first.');
        return;
      }

      // First check if exam exists in Firestore
      const examRef = doc(db, 'exams', selectedExam.id);
      const examDoc = await getDoc(examRef);
      
      if (!examDoc.exists()) {
        alert('This exam no longer exists. It may have been deleted. Please create a new exam.');
        setShowCreateModal(false);
        setSelectedExam(null); // Clear the invalid exam
        resetForm();
        await fetchExamsForClass(); // Refresh the list
        return;
      }

      const updateData = {
        title: formData.title,
        description: formData.description,
        type: formData.type,
        maxMarks: parseInt(formData.maxMarks),
        duration: parseInt(formData.duration),
        examDate: formData.examDate,
        startTime: formData.startTime,
        endTime: formData.endTime,
        instructions: formData.instructions,
        status: formData.status,
        isOnline: formData.isOnline || false,
        questions: formData.questions || [],
        selectedStudents: formData.selectedStudents || [],
        examScope: formData.selectedStudents && formData.selectedStudents.length > 0 ? 'selected' : 'all',
        updatedAt: new Date()
      };
      
      await updateDoc(examRef, updateData);
      setShowCreateModal(false);
      resetForm();
      setSelectedExam(null);
      await fetchExamsForClass();
      alert('Exam updated successfully!');
    } catch (error) {
      console.error('Error updating exam:', error);
      if (error.code === 'not-found') {
        alert('This exam no longer exists. Please create a new exam.');
        setShowCreateModal(false);
        setSelectedExam(null);
        resetForm();
        await fetchExamsForClass();
      } else {
        alert('Error updating exam: ' + error.message);
      }
    }
  };

  const handleDeleteExam = async (examId) => {
    if (window.confirm('Are you sure you want to delete this exam? This will also delete all results.')) {
      try {
        await deleteDoc(doc(db, 'exams', examId));
        fetchExamsForClass();
      } catch (error) {
        console.error('Error deleting exam:', error);
      }
    }
  };

  const handleGradeChange = (studentId, marks) => {
    setExamResults(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        marks: parseInt(marks) || 0,
        grade: calculateGrade(parseInt(marks) || 0, selectedExam.maxMarks)
      }
    }));
  };

  const calculateGrade = (marks, maxMarks) => {
    const percentage = (marks / maxMarks) * 100;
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

  const saveGrades = async (feedback = {}) => {
    try {
      // Save each student's marks to the marks collection
      const batch = Object.entries(examResults).map(async ([studentId, result]) => {
        const student = students.find(s => s.id === studentId);
        if (!student) return;

        const markData = {
          studentId,
          examId: selectedExam.id,
          courseId: selectedClass.courseId,
          courseName: selectedClass.courseName,
          examName: selectedExam.title,
          examType: selectedExam.type,
          marks: result.marks,
          grade: result.grade,
          totalMarks: selectedExam.maxMarks,
          percentage: Math.round((result.marks / selectedExam.maxMarks) * 100),
          feedback: feedback[studentId] || '',
          markedBy: 'teacher1', // In real app, get from auth
          markedAt: new Date(),
          examDate: selectedExam.examDate,
          className: selectedClass.className
        };

        // Check if mark already exists for this student and exam
        const marksQuery = query(
          collection(db, 'marks'),
          where('studentId', '==', studentId),
          where('examId', '==', selectedExam.id)
        );
        const existingMarks = await getDocs(marksQuery);

        if (existingMarks.empty) {
          // Create new mark record
          await addDoc(collection(db, 'marks'), markData);
        } else {
          // Update existing mark record
          await updateDoc(doc(db, 'marks', existingMarks.docs[0].id), markData);
        }
      });

      await Promise.all(batch);

      // Update exam status to graded
      const examRef = doc(db, 'exams', selectedExam.id);
      await updateDoc(examRef, {
        results: examResults,
        status: 'graded',
        gradedAt: new Date()
      });

      setShowGradeModal(false);
      fetchExamsForClass();
      alert('Grades and feedback saved successfully! Students can now view their results.');
    } catch (error) {
      console.error('Error saving grades:', error);
      alert('Error saving grades. Please try again.');
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      type: 'quiz',
      maxMarks: 100,
      duration: 60,
      examDate: '',
      startTime: '',
      endTime: '',
      instructions: '',
      status: 'draft',
      isOnline: false,
      questions: []
    });
    setSelectedExam(null);
  };

  const openEditModal = (exam) => {
    setSelectedExam(exam);
    setFormData({
      title: exam.title || '',
      description: exam.description || '',
      type: exam.type || 'quiz',
      maxMarks: exam.maxMarks?.toString() || '100',
      duration: exam.duration?.toString() || '60',
      examDate: exam.examDate || '',
      startTime: exam.startTime || '',
      endTime: exam.endTime || '',
      instructions: exam.instructions || '',
      status: exam.status || 'draft',
      isOnline: exam.isOnline || false,
      questions: exam.questions || []
    });
    setShowCreateModal(true);
  };

  const openGradeModal = (exam) => {
    setSelectedExam(exam);
    const initialResults = {};
    getStudentsForClass().forEach(student => {
      initialResults[student.id] = exam.results?.[student.id] || {
        marks: 0,
        grade: 'F'
      };
    });
    
    setExamResults(initialResults);
    setShowGradeModal(true);
  };

  const openQuestionsModal = (exam) => {
    setSelectedExam(exam);
    setFormData({
      ...formData,
      questions: exam.questions || []
    });
    setShowQuestionsModal(true);
  };

  const openSubmissionsModal = async (exam) => {
    setSelectedExam(exam);
    try {
      // Fetch exam submissions
      const submissionsQuery = query(
        collection(db, 'examSubmissions'),
        where('examId', '==', exam.id)
      );
      const submissionsSnap = await getDocs(submissionsQuery);
      const submissionsData = submissionsSnap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      })).sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)); // Sort client-side
      setExamSubmissions(submissionsData);
      setShowSubmissionsModal(true);
    } catch (error) {
      console.error('Error fetching submissions:', error);
    }
  };

  const handleStartOnlineExam = async (examId) => {
    try {
      const examRef = doc(db, 'exams', examId);
      await updateDoc(examRef, {
        status: 'in-progress',
        startedAt: new Date()
      });
      fetchExamsForClass();
      alert('Online exam started! Students can now access the exam.');
    } catch (error) {
      console.error('Error starting exam:', error);
    }
  };

  const handleStopOnlineExam = async (examId) => {
    try {
      const examRef = doc(db, 'exams', examId);
      await updateDoc(examRef, {
        status: 'completed',
        endedAt: new Date()
      });
      fetchExamsForClass();
      alert('Online exam stopped! No more submissions will be accepted.');
    } catch (error) {
      console.error('Error stopping exam:', error);
    }
  };

  const addQuestion = () => {
    const newQuestion = {
      id: Date.now().toString(),
      question: '',
      type: 'multiple-choice', // 'multiple-choice', 'true-false', 'short-answer', 'essay'
      options: ['', '', '', ''],
      correctAnswer: '',
      marks: 5,
      explanation: '' // Optional explanation for the answer
    };
    setFormData(prev => ({
      ...prev,
      questions: [...(prev.questions || []), newQuestion]
    }));
  };

  const updateQuestion = (questionId, field, value) => {
    setFormData(prev => ({
      ...prev,
      questions: prev.questions.map(q => {
        if (q.id === questionId) {
          if (field === 'type') {
            // Reset options and correct answer when changing question type
            const resetQuestion = { ...q, [field]: value };
            if (value === 'true-false') {
              resetQuestion.options = ['True', 'False'];
              resetQuestion.correctAnswer = '';
            } else if (value === 'short-answer' || value === 'essay') {
              resetQuestion.options = [];
              resetQuestion.correctAnswer = '';
            } else if (value === 'multiple-choice') {
              resetQuestion.options = ['', '', '', ''];
              resetQuestion.correctAnswer = '';
            }
            return resetQuestion;
          }
          return { ...q, [field]: value };
        }
        return q;
      })
    }));
  };

  const updateQuestionOption = (questionId, optionIndex, value) => {
    setFormData(prev => ({
      ...prev,
      questions: prev.questions.map(q => 
        q.id === questionId 
          ? { 
              ...q, 
              options: q.options.map((opt, idx) => idx === optionIndex ? value : opt)
            } 
          : q
      )
    }));
  };

  const removeQuestion = (questionId) => {
    setFormData(prev => ({
      ...prev,
      questions: prev.questions.filter(q => q.id !== questionId)
    }));
  };

  const getQuestionTypeLabel = (type) => {
    const types = {
      'multiple-choice': 'Multiple Choice',
      'true-false': 'True/False',
      'short-answer': 'Short Answer',
      'essay': 'Essay/Description'
    };
    return types[type] || type;
  };

  const handleUpdateExamQuestions = async () => {
    try {
      // First check if exam exists
      const examRef = doc(db, 'exams', selectedExam.id);
      const examDoc = await getDoc(examRef);
      
      if (!examDoc.exists()) {
        alert('This exam no longer exists. Please refresh the page and try again.');
        return;
      }

      const totalMarks = formData.questions.reduce((sum, q) => sum + (q.marks || 0), 0);
      
      await updateDoc(examRef, {
        questions: formData.questions,
        totalMarks: totalMarks,
        isOnline: true,
        updatedAt: new Date()
      });
      
      fetchExamsForClass();
      alert('Questions updated successfully!');
    } catch (error) {
      console.error('Error updating questions:', error);
      if (error.code === 'not-found') {
        alert('This exam no longer exists. Please refresh the page and try again.');
      } else {
        alert('Error updating questions. Please try again.');
      }
    }
  };

  const handleGradeSubmission = async (submissionId, grades) => {
    try {
      const submissionRef = doc(db, 'examSubmissions', submissionId);
      await updateDoc(submissionRef, {
        graded: true,
        grades: grades,
        gradedAt: new Date(),
        gradedBy: 'teacher1'
      });
      
      // Update student marks
      const submission = examSubmissions.find(s => s.id === submissionId);
      if (submission) {
        const markData = {
          studentId: submission.studentId,
          examId: selectedExam.id,
          courseId: selectedClass.courseId,
          courseName: selectedClass.courseName,
          examName: selectedExam.title,
          examType: selectedExam.type,
          marks: grades.totalMarks,
          grade: calculateGrade(grades.totalMarks, grades.maxMarks),
          totalMarks: grades.maxMarks,
          percentage: grades.percentage,
          feedback: grades.feedback || '',
          markedBy: 'teacher1',
          markedAt: new Date(),
          examDate: selectedExam.examDate,
          className: selectedClass.className
        };

        const marksQuery = query(
          collection(db, 'marks'),
          where('studentId', '==', submission.studentId),
          where('examId', '==', selectedExam.id)
        );
        const existingMarks = await getDocs(marksQuery);

        if (existingMarks.empty) {
          await addDoc(collection(db, 'marks'), markData);
        } else {
          await updateDoc(doc(db, 'marks', existingMarks.docs[0].id), markData);
        }
      }
      
      openSubmissionsModal(selectedExam); // Refresh submissions
      alert('Submission graded successfully!');
    } catch (error) {
      console.error('Error grading submission:', error);
    }
  };

  const autoGradeSubmission = (submission, examQuestions) => {
    const getAnswerForQuestion = (question, index) => {
      const answers = submission?.answers;
      if (!answers) return '';
      if (Array.isArray(answers)) return answers[index] ?? '';
      if (typeof answers === 'object') {
        if (question?.id != null && answers[question.id] != null) return answers[question.id];
        if (index != null && answers[index] != null) return answers[index];
      }
      return '';
    };

    let totalMarks = 0;
    let maxMarks = 0;
    const results = [];
    const needsManualGrading = [];

    examQuestions.forEach((question, index) => {
      maxMarks += question.marks;
      const studentAnswer = getAnswerForQuestion(question, index);
      
      if (question.type === 'multiple-choice' || question.type === 'true-false') {
        // Auto-grade objective questions
        if (studentAnswer === question.correctAnswer) {
          totalMarks += question.marks;
          results.push({
            questionId: question.id,
            correct: true,
            marks: question.marks,
            studentAnswer,
            correctAnswer: question.correctAnswer
          });
        } else {
          results.push({
            questionId: question.id,
            correct: false,
            marks: 0,
            studentAnswer,
            correctAnswer: question.correctAnswer
          });
        }
      } else if (question.type === 'short-answer' || question.type === 'essay') {
        // Mark for manual grading
        needsManualGrading.push({
          questionId: question.id,
          questionText: question.question,
          studentAnswer,
          maxMarks: question.marks,
          type: question.type
        });
        results.push({
          questionId: question.id,
          needsManualGrading: true,
          marks: 0,
          studentAnswer,
          maxMarks: question.marks
        });
      } else if (question.type === 'text') {
        // Mark for manual grading
        needsManualGrading.push({
          questionId: question.id,
          questionText: question.question,
          studentAnswer,
          maxMarks: question.marks,
          type: question.type
        });
        results.push({
          questionId: question.id,
          needsManualGrading: true,
          marks: 0,
          studentAnswer,
          maxMarks: question.marks
        });
      }
    });

    return {
      totalMarks,
      maxMarks,
      percentage: maxMarks > 0 ? Math.round((totalMarks / maxMarks) * 100) : 0,
      results,
      needsManualGrading,
      autoGraded: totalMarks,
      manualGradingPending: needsManualGrading.length
    };
  };

  const getStudentsForClass = () => {
    if (!selectedClass) return [];
    return students.filter(student => 
      selectedClass.enrolledStudentIds?.includes(student.id)
    );
  };

  const getStatusColor = (status) => {
    const colors = {
      draft: 'bg-gray-100 text-gray-800',
      scheduled: 'bg-blue-100 text-blue-800',
      'in-progress': 'bg-yellow-100 text-yellow-800',
      completed: 'bg-purple-100 text-purple-800',
      graded: 'bg-green-100 text-green-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const filteredExams = filterExams();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">Exam Management</h1>
            <p className="text-purple-100">Create, conduct, and grade exams for your classes</p>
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
          {/* Exam Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatCard title="Total Exams" value={exams.length} color="blue" />
            <StatCard title="Scheduled" value={exams.filter(e => e.status === 'scheduled').length} color="orange" />
            <StatCard title="Completed" value={exams.filter(e => e.status === 'completed').length} color="purple" />
            <StatCard title="Graded" value={exams.filter(e => e.status === 'graded').length} color="green" />
          </div>

          {/* Exam Actions */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">
                Exams for {selectedClass.grade} - {selectedClass.section}
              </h3>
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
              >
                <Plus size={16} />
                Create Exam
              </button>
            </div>

            {/* Search and Filter */}
            <div className="flex flex-col sm:flex-row gap-4 mb-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Search exams..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="">All Status</option>
                {statusOptions.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            {/* Exams List */}
            <div className="space-y-3">
              {filteredExams.map((exam) => (
                <ExamCard 
                  key={exam.id}
                  exam={exam}
                  onEdit={() => openEditModal(exam)}
                  onDelete={() => handleDeleteExam(exam.id)}
                  onGrade={() => openGradeModal(exam)}
                  onQuestions={() => openQuestionsModal(exam)}
                  onSubmissions={() => openSubmissionsModal(exam)}
                  onStartExam={() => handleStartOnlineExam(exam.id)}
                  onStopExam={() => handleStopOnlineExam(exam.id)}
                />
              ))}
              {filteredExams.length === 0 && (
                <div className="text-center py-8">
                  <Award className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No exams found</h3>
                  <p className="mt-1 text-sm text-gray-500">Create your first exam for this class</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Create/Edit Exam Modal */}
      {showCreateModal && (
        <Modal title={selectedExam ? 'Edit Exam' : 'Create New Exam'} onClose={() => setShowCreateModal(false)}>
          <ExamForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={selectedExam ? handleUpdateExam : handleCreateExam}
            onCancel={() => setShowCreateModal(false)}
            isEdit={!!selectedExam}
            onManageQuestions={() => {
              if (formData.isOnline) {
                if (selectedExam) {
                  openQuestionsModal(selectedExam);
                } else {
                  alert('Please create the exam first, then you can add questions.');
                }
              }
            }}
          />
        </Modal>
      )}

      {/* Grade Exam Modal */}
      {showGradeModal && selectedExam && (
        <Modal title={`Grade Exam: ${selectedExam.title}`} onClose={() => setShowGradeModal(false)}>
          <GradeForm 
            exam={selectedExam}
            students={getStudentsForClass()}
            examResults={examResults}
            onGradeChange={handleGradeChange}
            onSave={saveGrades}
            onCancel={() => setShowGradeModal(false)}
          />
        </Modal>
      )}

      {/* Questions Modal */}
      {showQuestionsModal && selectedExam && (
        <Modal title={`Manage Questions: ${selectedExam.title}`} onClose={() => setShowQuestionsModal(false)}>
          <QuestionsForm 
            questions={formData.questions}
            onAddQuestion={addQuestion}
            onUpdateQuestion={updateQuestion}
            onUpdateQuestionOption={updateQuestionOption}
            onRemoveQuestion={removeQuestion}
            getQuestionTypeLabel={getQuestionTypeLabel}
            onSave={async () => {
              await handleUpdateExamQuestions();
              setShowQuestionsModal(false);
            }}
            onCancel={() => setShowQuestionsModal(false)}
          />
        </Modal>
      )}

      {/* Submissions Modal */}
      {showSubmissionsModal && selectedExam && (
        <Modal title={`Exam Submissions: ${selectedExam.title}`} onClose={() => setShowSubmissionsModal(false)}>
          <SubmissionsForm 
            exam={selectedExam}
            submissions={examSubmissions}
            students={getStudentsForClass()}
            onGradeSubmission={handleGradeSubmission}
            autoGradeSubmission={autoGradeSubmission}
            getQuestionTypeLabel={getQuestionTypeLabel}
          />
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
        <Award className="text-purple-600" size={20} />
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

const ExamCard = ({ exam, onEdit, onDelete, onGrade, onQuestions, onSubmissions, onStartExam, onStopExam }) => {
  const getStatusColor = (status) => {
    const colors = {
      draft: 'bg-gray-100 text-gray-800',
      scheduled: 'bg-blue-100 text-blue-800',
      'in-progress': 'bg-yellow-100 text-yellow-800',
      completed: 'bg-purple-100 text-purple-800',
      graded: 'bg-green-100 text-green-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const submittedCount = Object.keys(exam.results || {}).length;

  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h4 className="font-semibold text-gray-900">{exam.title}</h4>
            <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(exam.status)}`}>
              {exam.status}
            </span>
            {exam.isOnline && (
              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full flex items-center gap-1">
                <Monitor size={12} />
                Online
              </span>
            )}
          </div>
          <p className="text-sm text-gray-600 mb-2">{exam.description}</p>
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span className="flex items-center gap-1">
              <Calendar size={14} />
              {exam.examDate}
            </span>
            <span className="flex items-center gap-1">
              <Clock size={14} />
              {exam.duration} min
            </span>
            <span className="flex items-center gap-1">
              <Award size={14} />
              {exam.maxMarks} marks
            </span>
            {exam.isOnline && (
              <span className="flex items-center gap-1">
                <Users size={14} />
                {submittedCount} submitted
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 ml-4">
          {exam.isOnline && exam.status === 'scheduled' && (
            <button
              onClick={onStartExam}
              className="p-2 text-green-600 hover:text-green-800 hover:bg-green-50 rounded"
              title="Start Online Exam"
            >
              <Play size={16} />
            </button>
          )}
          {exam.isOnline && exam.status === 'in-progress' && (
            <button
              onClick={onStopExam}
              className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded"
              title="Stop Online Exam"
            >
              <Square size={16} />
            </button>
          )}
          {exam.isOnline && (
            <button
              onClick={onQuestions}
              className="p-2 text-purple-600 hover:text-purple-800 hover:bg-purple-50 rounded"
              title="Manage Questions"
            >
              <FileText size={16} />
            </button>
          )}
          {exam.isOnline && (
            <button
              onClick={onSubmissions}
              className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded"
              title="View Submissions"
            >
              <Eye size={16} />
            </button>
          )}
          <button
            onClick={onGrade}
            className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded"
            title="Grade Exam"
          >
            <Edit size={16} />
          </button>
          <button
            onClick={onDelete}
            className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded"
            title="Delete Exam"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

const ExamForm = ({ formData, setFormData, onSubmit, onCancel, isEdit, onManageQuestions }) => {
  const examTypes = ['Quiz', 'Monthly Test', 'Mid-term', 'Final Exam', 'Assignment'];
  const statusOptions = ['draft', 'scheduled', 'in-progress', 'completed'];
  const { currentUser } = useAuth();
  
  // Get teacher's classes and students
  const [teacherClasses, setTeacherClasses] = useState([]);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState(formData.classId || '');
  const [selectedStudents, setSelectedStudents] = useState(formData.selectedStudents || []);
  
  useEffect(() => {
    fetchTeacherClasses();
  }, []);
  
  useEffect(() => {
    if (selectedClassId) {
      fetchStudentsForClass(selectedClassId);
    }
  }, [selectedClassId]);
  
  const fetchTeacherClasses = async () => {
    try {
      const classesQuery = query(
        collection(db, 'classes'),
        where('teacherId', '==', currentUser.uid)
      );
      const classesSnap = await getDocs(classesQuery);
      const classesData = classesSnap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      }));
      setTeacherClasses(classesData);
    } catch (error) {
      console.error('Error fetching classes:', error);
    }
  };
  
  const fetchStudentsForClass = async (classId) => {
    try {
      // Get students enrolled in this class
      const studentsQuery = query(
        collection(db, 'user'),
        where('role', '==', 'student'),
        where('classId', '==', classId)
      );
      const studentsSnap = await getDocs(studentsQuery);
      const studentsData = studentsSnap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      }));
      setAvailableStudents(studentsData);
    } catch (error) {
      console.error('Error fetching students:', error);
    }
  };
  
  const handleClassChange = (classId) => {
    setSelectedClassId(classId);
    setSelectedStudents([]); // Reset selected students when class changes
    
    const selectedClass = teacherClasses.find(cls => cls.id === classId);
    if (selectedClass) {
      setFormData({
        ...formData,
        classId: classId,
        className: `${selectedClass.grade} - ${selectedClass.section}`,
        selectedStudents: []
      });
    }
  };
  
  const handleStudentToggle = (studentId) => {
    const newSelectedStudents = selectedStudents.includes(studentId)
      ? selectedStudents.filter(id => id !== studentId)
      : [...selectedStudents, studentId];
    
    setSelectedStudents(newSelectedStudents);
    setFormData({
      ...formData,
      selectedStudents: newSelectedStudents
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Exam Title</label>
          <input
            type="text"
            required
            value={formData.title}
            onChange={(e) => setFormData({...formData, title: e.target.value})}
            placeholder="e.g., Quran Memorization Test"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
            placeholder="Brief description of the exam"
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
        
        {/* Class Selection */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Select Class *</label>
          <select
            required
            value={selectedClassId}
            onChange={(e) => handleClassChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          >
            <option value="">Choose a class...</option>
            {teacherClasses.map((cls) => (
              <option key={cls.id} value={cls.id}>
                Class {cls.grade} - {cls.section}
              </option>
            ))}
          </select>
        </div>
        
        {/* Student Selection */}
        {selectedClassId && (
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Select Students (Leave empty for all students)
            </label>
            <div className="border border-gray-300 rounded-lg p-3 max-h-40 overflow-y-auto">
              <div className="mb-2">
                <button
                  type="button"
                  onClick={() => {
                    const allStudentIds = availableStudents.map(s => s.id);
                    setSelectedStudents(allStudentIds);
                    setFormData({...formData, selectedStudents: allStudentIds});
                  }}
                  className="text-sm text-purple-600 hover:text-purple-700"
                >
                  Select All
                </button>
                <span className="mx-2">|</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStudents([]);
                    setFormData({...formData, selectedStudents: []});
                  }}
                  className="text-sm text-purple-600 hover:text-purple-700"
                >
                  Clear All
                </button>
              </div>
              {availableStudents.length > 0 ? (
                availableStudents.map((student) => (
                  <label key={student.id} className="flex items-center space-x-2 py-1">
                    <input
                      type="checkbox"
                      checked={selectedStudents.includes(student.id)}
                      onChange={() => handleStudentToggle(student.id)}
                      className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                    />
                    <span className="text-sm text-gray-700">
                      {student.firstName} {student.lastName} ({student.studentId})
                    </span>
                  </label>
                ))
              ) : (
                <p className="text-sm text-gray-500">No students found in this class</p>
              )}
            </div>
            {selectedStudents.length > 0 && (
              <p className="text-xs text-gray-600 mt-1">
                {selectedStudents.length} student(s) selected
              </p>
            )}
          </div>
        )}
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Exam Type</label>
          <select
            required
            value={formData.type}
            onChange={(e) => setFormData({...formData, type: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          >
            {examTypes.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select
            value={formData.status}
            onChange={(e) => setFormData({...formData, status: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          >
            {statusOptions.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Online Exam Mode</label>
              <p className="text-xs text-gray-500">Enable to allow students to take this exam online</p>
            </div>
            <button
              type="button"
              onClick={() => setFormData({...formData, isOnline: !formData.isOnline})}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                formData.isOnline ? 'bg-purple-600' : 'bg-gray-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  formData.isOnline ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          {formData.isOnline && (
            <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-lg">
              <div className="flex items-center gap-2 text-purple-700">
                <Monitor size={16} />
                <span className="text-sm font-medium">Online exam enabled</span>
              </div>
              <p className="text-xs text-purple-600 mt-1">
                Students can access this exam through their portal. You can add questions and manage submissions.
              </p>
            </div>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Maximum Marks</label>
          <input
            type="number"
            required
            value={formData.maxMarks}
            onChange={(e) => setFormData({...formData, maxMarks: e.target.value})}
            placeholder="100"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
          <input
            type="number"
            required
            value={formData.duration}
            onChange={(e) => setFormData({...formData, duration: e.target.value})}
            placeholder="60"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Exam Date</label>
          <input
            type="date"
            required
            value={formData.examDate}
            onChange={(e) => setFormData({...formData, examDate: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
          <input
            type="time"
            required
            value={formData.startTime}
            onChange={(e) => setFormData({...formData, startTime: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Instructions</label>
          <textarea
            value={formData.instructions}
            onChange={(e) => setFormData({...formData, instructions: e.target.value})}
            placeholder="Special instructions for students"
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
      </div>
      <div className="flex justify-between items-center pt-4 border-t">
        <div>
          {formData.isOnline && (
            <button
              type="button"
              onClick={onManageQuestions}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
            >
              <FileText size={16} />
              Manage Questions
            </button>
          )}
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            {isEdit ? 'Update Exam' : 'Create Exam'}
          </button>
        </div>
      </div>
    </form>
  );
};

const GradeForm = ({ exam, students, examResults, onGradeChange, onSave, onCancel }) => {
  const [feedback, setFeedback] = useState({});
  const [searchTerm, setSearchTerm] = useState('');

  const calculateGrade = (marks, maxMarks) => {
    const percentage = (marks / maxMarks) * 100;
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

  const handleFeedbackChange = (studentId, value) => {
    setFeedback(prev => ({
      ...prev,
      [studentId]: value
    }));
  };

  const handleGradeChangeWithFeedback = (studentId, marks) => {
    onGradeChange(studentId, marks);
  };

  const averageMarks = students.length > 0 
    ? Math.round(Object.values(examResults).reduce((sum, result) => sum + (result.marks || 0), 0) / students.length)
    : 0;

  const filteredStudents = students.filter(student => 
    student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getPerformanceStats = () => {
    const results = Object.values(examResults);
    const passed = results.filter(r => r.marks >= (exam.maxMarks * 0.5)).length;
    const excellent = results.filter(r => r.marks >= (exam.maxMarks * 0.8)).length;
    const failed = results.filter(r => r.marks < (exam.maxMarks * 0.5)).length;
    
    return { passed, excellent, failed, total: results.length };
  };

  const stats = getPerformanceStats();

  return (
    <div className="space-y-4">
      {/* Exam Stats */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700">Class Average</p>
            <p className="text-lg font-bold text-purple-600">{averageMarks}/{exam.maxMarks}</p>
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700">Passed</p>
            <p className="text-lg font-bold text-green-600">{stats.passed}/{stats.total}</p>
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700">Excellent</p>
            <p className="text-lg font-bold text-blue-600">{stats.excellent}/{stats.total}</p>
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700">Failed</p>
            <p className="text-lg font-bold text-red-600">{stats.failed}/{stats.total}</p>
          </div>
        </div>
      </div>

      {/* Search */}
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

      {/* Students Table */}
      <div className="max-h-96 overflow-y-auto">
        <table className="w-full">
          <thead className="sticky top-0 bg-white border-b">
            <tr>
              <th className="text-left py-3 text-sm font-medium text-gray-700">Student</th>
              <th className="text-center py-3 text-sm font-medium text-gray-700">Marks</th>
              <th className="text-center py-3 text-sm font-medium text-gray-700">Grade</th>
              <th className="text-left py-3 text-sm font-medium text-gray-700">Feedback</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.map((student) => {
              const result = examResults[student.id] || { marks: 0, grade: 'F' };
              return (
                <tr key={student.id} className="border-b hover:bg-gray-50">
                  <td className="py-3">
                    <p className="font-medium text-gray-900">{student.name}</p>
                    <p className="text-xs text-gray-500">{student.email}</p>
                  </td>
                  <td className="py-3 text-center">
                    <input
                      type="number"
                      min="0"
                      max={exam.maxMarks}
                      value={result.marks}
                      onChange={(e) => handleGradeChangeWithFeedback(student.id, e.target.value)}
                      className="w-20 px-2 py-1 border border-gray-300 rounded text-center focus:ring-2 focus:ring-purple-500"
                    />
                    <span className="text-xs text-gray-500 ml-1">/{exam.maxMarks}</span>
                  </td>
                  <td className="py-3 text-center">
                    <span className={`px-2 py-1 text-xs rounded-full font-medium ${getGradeColor(result.grade)}`}>
                      {result.grade}
                    </span>
                  </td>
                  <td className="py-3">
                    <input
                      type="text"
                      placeholder="Add feedback..."
                      value={feedback[student.id] || ''}
                      onChange={(e) => handleFeedbackChange(student.id, e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-purple-500"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2 p-4 bg-gray-50 rounded-lg">
        <button
          onClick={() => {
            const updatedResults = {};
            students.forEach(student => {
              updatedResults[student.id] = {
                marks: exam.maxMarks,
                grade: 'A+'
              };
            });
            Object.keys(updatedResults).forEach(studentId => {
              onGradeChange(studentId, exam.maxMarks);
            });
          }}
          className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
        >
          Mark All Excellent
        </button>
        <button
          onClick={() => {
            const updatedResults = {};
            students.forEach(student => {
              const marks = Math.round(exam.maxMarks * 0.75);
              updatedResults[student.id] = {
                marks: marks,
                grade: calculateGrade(marks, exam.maxMarks)
              };
            });
            Object.keys(updatedResults).forEach(studentId => {
              onGradeChange(studentId, updatedResults[studentId].marks);
            });
          }}
          className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
        >
          Mark All Good (75%)
        </button>
        <button
          onClick={() => {
            const updatedResults = {};
            students.forEach(student => {
              const marks = Math.round(exam.maxMarks * 0.5);
              updatedResults[student.id] = {
                marks: marks,
                grade: calculateGrade(marks, exam.maxMarks)
              };
            });
            Object.keys(updatedResults).forEach(studentId => {
              onGradeChange(studentId, updatedResults[studentId].marks);
            });
          }}
          className="px-3 py-1 bg-yellow-600 text-white rounded text-sm hover:bg-yellow-700"
        >
          Mark All Average (50%)
        </button>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <button
          onClick={onCancel}
          className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          onClick={() => onSave(feedback)}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
        >
          Save Grades & Feedback
        </button>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, color }) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    orange: 'bg-orange-500',
    purple: 'bg-purple-500'
  };

  return (
    <div className="bg-white rounded-xl p-4 shadow-md">
      <div className="flex items-center">
        <div className={`${colorClasses[color]} p-2 rounded-lg`}>
          <Award className="text-white" size={20} />
        </div>
        <div className="ml-3">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  );
};

const Modal = ({ title, children, onClose }) => (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
    <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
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

const QuestionsForm = ({ questions, onAddQuestion, onUpdateQuestion, onUpdateQuestionOption, onRemoveQuestion, getQuestionTypeLabel, onSave, onCancel }) => {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium">Exam Questions</h3>
        <button
          onClick={onAddQuestion}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
        >
          <Plus size={16} />
          Add Question
        </button>
      </div>

      <div className="max-h-96 overflow-y-auto space-y-4">
        {questions.map((question, index) => (
          <div key={question.id} className="border border-gray-200 rounded-lg p-4">
            <div className="flex justify-between items-start mb-3">
              <h4 className="font-medium">Question {index + 1}</h4>
              <button
                onClick={() => onRemoveQuestion(question.id)}
                className="text-red-600 hover:text-red-800"
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Question Type</label>
                <select
                  value={question.type}
                  onChange={(e) => onUpdateQuestion(question.id, 'type', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                >
                  <option value="multiple-choice">Multiple Choice</option>
                  <option value="true-false">True/False</option>
                  <option value="short-answer">Short Answer</option>
                  <option value="essay">Essay/Description</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Question</label>
                <textarea
                  value={question.question}
                  onChange={(e) => onUpdateQuestion(question.id, 'question', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  rows={3}
                  placeholder="Enter your question here..."
                />
              </div>

              {(question.type === 'multiple-choice' || question.type === 'true-false') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Options</label>
                  {question.type === 'multiple-choice' ? (
                    <div className="space-y-2">
                      {question.options.map((option, optIndex) => (
                        <div key={optIndex} className="flex items-center gap-2">
                          <span className="text-sm font-medium w-8">{String.fromCharCode(65 + optIndex)}.</span>
                          <input
                            type="text"
                            value={option}
                            onChange={(e) => onUpdateQuestionOption(question.id, optIndex, e.target.value)}
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                            placeholder={`Option ${optIndex + 1}`}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {question.options.map((option, optIndex) => (
                        <div key={optIndex} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct-${question.id}`}
                            checked={question.correctAnswer === option}
                            onChange={() => onUpdateQuestion(question.id, 'correctAnswer', option)}
                            className="text-purple-600"
                          />
                          <label className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50">
                            {option}
                          </label>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {(question.type === 'multiple-choice' || question.type === 'true-false') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Correct Answer</label>
                  {question.type === 'multiple-choice' ? (
                    <select
                      value={question.correctAnswer}
                      onChange={(e) => onUpdateQuestion(question.id, 'correctAnswer', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="">Select correct answer</option>
                      {question.options.map((option, optIndex) => (
                        <option key={optIndex} value={option}>
                          {String.fromCharCode(65 + optIndex)}. {option}
                        </option>
                      ))}
                    </select>
                  ) : null}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Marks</label>
                  <input
                    type="number"
                    min="1"
                    value={question.marks}
                    onChange={(e) => onUpdateQuestion(question.id, 'marks', parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Explanation (Optional)</label>
                  <input
                    type="text"
                    value={question.explanation || ''}
                    onChange={(e) => onUpdateQuestion(question.id, 'explanation', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="Explain the answer..."
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {questions.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <FileText className="mx-auto h-12 w-12 text-gray-400" />
          <p className="mt-2">No questions added yet</p>
          <p className="text-sm">Click "Add Question" to get started</p>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-4 border-t">
        <button
          onClick={onCancel}
          className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          onClick={onSave}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
        >
          Save Questions
        </button>
      </div>
    </div>
  );
};

const SubmissionsForm = ({ exam, submissions, students, onGradeSubmission, autoGradeSubmission, getQuestionTypeLabel }) => {
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [gradingData, setGradingData] = useState({});

  const getSubmittedAtDate = (submittedAt) => {
    if (!submittedAt) return null;
    if (typeof submittedAt?.toDate === 'function') return submittedAt.toDate();
    if (typeof submittedAt === 'string' || typeof submittedAt === 'number') {
      const d = new Date(submittedAt);
      return isNaN(d.getTime()) ? null : d;
    }
    if (typeof submittedAt === 'object' && typeof submittedAt.seconds === 'number') {
      const d = new Date(submittedAt.seconds * 1000);
      return isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(submittedAt);
    return isNaN(d.getTime()) ? null : d;
  };

  const formatSubmittedAt = (submittedAt) => {
    const date = getSubmittedAtDate(submittedAt);
    return date ? date.toLocaleString() : 'N/A';
  };

  const getTimeSpentMinutes = (submission) => {
    if (typeof submission?.timeSpent === 'number') return submission.timeSpent;
    if (typeof submission?.timeSpent === 'string' && submission.timeSpent.trim() !== '') {
      const n = Number(submission.timeSpent);
      return Number.isFinite(n) ? n : null;
    }
    if (typeof submission?.timeTaken === 'number') return Math.round(submission.timeTaken / 60);
    return null;
  };

  const handleGradeSubmissionClick = (submission) => {
    const autoGraded = autoGradeSubmission(submission, exam.questions || []);
    setSelectedSubmission(submission);
    setGradingData({
      ...autoGraded,
      feedback: submission.feedback || '',
      manualGrades: autoGraded.needsManualGrading.reduce((acc, item) => {
        acc[item.questionId] = { marks: 0, feedback: '' };
        return acc;
      }, {})
    });
  };

  const updateManualGrade = (questionId, field, value) => {
    setGradingData(prev => ({
      ...prev,
      manualGrades: {
        ...prev.manualGrades,
        [questionId]: {
          ...prev.manualGrades[questionId],
          [field]: value
        }
      }
    }));
  };

  const calculateFinalGrades = () => {
    let totalManualMarks = 0;
    Object.values(gradingData.manualGrades || {}).forEach(grade => {
      totalManualMarks += parseInt(grade.marks) || 0;
    });

    const finalMarks = gradingData.autoGraded + totalManualMarks;
    const finalPercentage = Math.round((finalMarks / gradingData.maxMarks) * 100);

    return {
      totalMarks: finalMarks,
      maxMarks: gradingData.maxMarks,
      percentage: finalPercentage,
      feedback: gradingData.feedback,
      autoGraded: gradingData.autoGraded,
      manualGraded: totalManualMarks
    };
  };

  const getStudentName = (studentId) => {
    const student = students.find(s => s.id === studentId);
    return student ? student.name : 'Unknown Student';
  };

  return (
    <div className="space-y-4">
      {!selectedSubmission ? (
        <>
          <h3 className="text-lg font-medium">Student Submissions</h3>
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-white border-b">
                <tr>
                  <th className="text-left py-2 text-sm font-medium text-gray-700">Student</th>
                  <th className="text-center py-2 text-sm font-medium text-gray-700">Submitted</th>
                  <th className="text-center py-2 text-sm font-medium text-gray-700">Time Spent</th>
                  <th className="text-center py-2 text-sm font-medium text-gray-700">Status</th>
                  <th className="text-center py-2 text-sm font-medium text-gray-700">Action</th>
                </tr>
              </thead>
              <tbody>
                {submissions.map((submission) => (
                  <tr key={submission.id} className="border-b">
                    <td className="py-3">
                      <p className="font-medium">{submission.studentName || getStudentName(submission.studentId)}</p>
                    </td>
                    <td className="py-3 text-center text-sm">
                      {formatSubmittedAt(submission.submittedAt)}
                    </td>
                    <td className="py-3 text-center text-sm">
                      {getTimeSpentMinutes(submission) ?? 'N/A'} min
                    </td>
                    <td className="py-3 text-center">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        submission.graded 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {submission.graded ? 'Graded' : 'Pending'}
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      <button
                        onClick={() => handleGradeSubmissionClick(submission)}
                        className="px-3 py-1 bg-purple-600 text-white rounded text-sm hover:bg-purple-700"
                      >
                        {submission.graded ? 'Review' : 'Grade'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">
              Grading: {getStudentName(selectedSubmission.studentId)}
            </h3>
            <button
              onClick={() => setSelectedSubmission(null)}
              className="px-3 py-1 border border-gray-300 rounded text-sm hover:bg-gray-50"
            >
              Back to List
            </button>
          </div>

          <div className="space-y-4">
            {/* Auto-graded questions */}
            {gradingData.results?.filter(r => !r.needsManualGrading).map((result, index) => (
              <div key={result.questionId} className="border border-gray-200 rounded p-3">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium">Question {index + 1}</p>
                    <p className="text-sm text-gray-600">Answer: {result.studentAnswer}</p>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      result.correct 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {result.correct ? 'Correct' : 'Incorrect'}
                    </span>
                    <p className="text-sm font-medium">{result.marks} marks</p>
                  </div>
                </div>
              </div>
            ))}

            {/* Manual grading questions */}
            {gradingData.needsManualGrading?.map((item, index) => (
              <div key={item.questionId} className="border border-gray-200 rounded p-3">
                <h4 className="font-medium mb-2">Question {index + 1} ({getQuestionTypeLabel(item.type)})</h4>
                <p className="text-sm text-gray-600 mb-2">{item.questionText}</p>
                <div className="bg-gray-50 p-2 rounded mb-2">
                  <p className="text-sm font-medium">Student Answer:</p>
                  <p className="text-sm">{item.studentAnswer}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Marks</label>
                    <input
                      type="number"
                      min="0"
                      max={item.maxMarks}
                      value={gradingData.manualGrades?.[item.questionId]?.marks || 0}
                      onChange={(e) => updateManualGrade(item.questionId, 'marks', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                    <span className="text-xs text-gray-500">/ {item.maxMarks}</span>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Feedback</label>
                    <input
                      type="text"
                      value={gradingData.manualGrades?.[item.questionId]?.feedback || ''}
                      onChange={(e) => updateManualGrade(item.questionId, 'feedback', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      placeholder="Optional feedback..."
                    />
                  </div>
                </div>
              </div>
            ))}

            {/* Overall feedback */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Overall Feedback</label>
              <textarea
                value={gradingData.feedback || ''}
                onChange={(e) => setGradingData(prev => ({ ...prev, feedback: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                rows={3}
                placeholder="Provide overall feedback to the student..."
              />
            </div>

            {/* Grade Summary */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <p className="text-sm text-gray-600">Auto-graded</p>
                  <p className="text-lg font-bold text-green-600">{gradingData.autoGraded || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Manual graded</p>
                  <p className="text-lg font-bold text-blue-600">{calculateFinalGrades().manualGraded}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Marks</p>
                  <p className="text-lg font-bold text-purple-600">{calculateFinalGrades().totalMarks}/{calculateFinalGrades().maxMarks}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Percentage</p>
                  <p className="text-lg font-bold text-gray-900">{calculateFinalGrades().percentage}%</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setSelectedSubmission(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onGradeSubmission(selectedSubmission.id, calculateFinalGrades());
                  setSelectedSubmission(null);
                }}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
              >
                Save Grade
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default TeacherExams;
