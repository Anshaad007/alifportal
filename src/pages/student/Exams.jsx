import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, addDoc, updateDoc, orderBy, getDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Clock, 
  Play, 
  CheckCircle, 
  AlertCircle, 
  Calendar, 
  FileText, 
  Award,
  Timer,
  ChevronRight,
  BookOpen,
  Monitor
} from 'lucide-react';

const StudentExams = () => {
  const { currentUser } = useAuth();
  const [exams, setExams] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [studentData, setStudentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedExam, setSelectedExam] = useState(null);
  const [showExamModal, setShowExamModal] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [examStarted, setExamStarted] = useState(false);
  const [examSubmitted, setExamSubmitted] = useState(false);

  useEffect(() => {
    fetchStudentData();
  }, []);

  useEffect(() => {
    let timer;
    if (examStarted && timeRemaining > 0 && !examSubmitted) {
      timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            handleSubmitExam();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [examStarted, timeRemaining, examSubmitted]);

  const fetchStudentData = async () => {
    try {
      // Get student data from user collection (not students collection)
      const userRef = doc(db, 'user', currentUser.uid);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        setStudentData(userData);
        
        console.log('Student data for exams:', userData);
        console.log('Student className:', userData.className);

        // Fetch all exams and filter by student's class
        if (userData.className) {
          const examsQuery = query(
            collection(db, 'exams'),
            orderBy('examDate', 'desc')
          );
          const examsSnap = await getDocs(examsQuery);
          const allExamsData = examsSnap.docs.map(doc => ({ 
            id: doc.id, 
            ...doc.data() 
          }));
          
          console.log('All exams in database:', allExamsData);
          console.log('Student className:', userData.className);
          console.log('Student ID:', currentUser.uid);
          
          // Filter exams for this student's class
          const studentExams = allExamsData.filter(exam => {
            console.log('Checking exam:', exam.title);
            console.log('  - exam.className:', exam.className);
            console.log('  - exam.isOnline:', exam.isOnline);
            console.log('  - exam.status:', exam.status);
            console.log('  - exam.selectedStudents:', exam.selectedStudents);
            
            // Check if exam is for this student's class
            if (exam.className === userData.className) {
              console.log('  ✓ Class matches');
              
              // If exam has selectedStudents, check if student is included
              if (exam.selectedStudents && exam.selectedStudents.length > 0) {
                const isStudentSelected = exam.selectedStudents.includes(currentUser.uid);
                console.log('  - Student in selected list:', isStudentSelected);
                return isStudentSelected;
              }
              
              // If no selectedStudents, exam is for all students in the class
              console.log('  ✓ Exam is for all students in class');
              return true;
            } else {
              console.log('  ✗ Class does not match');
            }
            return false;
          });
          
          console.log('Filtered exams for student:', studentExams);
          setExams(studentExams);
        } else {
          console.log('No className found for student');
          setExams([]);
        }
      }
    } catch (error) {
      console.error('Error fetching student data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getExamStatus = (exam) => {
    const now = new Date();
    const examDate = new Date(exam.examDate);
    const startTime = exam.startTime ? new Date(`${exam.examDate}T${exam.startTime}`) : examDate;
    const endTime = exam.endTime ? new Date(`${exam.examDate}T${exam.endTime}`) : new Date(startTime.getTime() + exam.duration * 60000);

    console.log(`Exam status for ${exam.title}:`, {
      now: now.toISOString(),
      nowLocal: now.toLocaleString(),
      examDate: examDate.toISOString(),
      examDateLocal: examDate.toLocaleDateString(),
      startTime: startTime.toISOString(),
      startTimeLocal: startTime.toLocaleString(),
      endTime: endTime.toISOString(),
      endTimeLocal: endTime.toLocaleString(),
      isOnline: exam.isOnline,
      status: exam.status,
      examStartTime: exam.startTime,
      examEndTime: exam.endTime,
      duration: exam.duration
    });

    // Check if exam is started by teacher
    if (exam.status === 'draft') {
      console.log('  Status: draft (not started by teacher)');
      return 'draft';
    }

    if (exam.status === 'scheduled' && now < startTime) {
      console.log('  Status: scheduled but not started');
      return 'upcoming';
    }

    if (exam.status === 'in-progress' || (exam.status === 'scheduled' && now >= startTime && now <= endTime)) {
      console.log('  Status: available/in-progress');
      return 'available';
    }

    if (exam.status === 'completed' || now > endTime) {
      console.log('  Status: completed/expired');
      return 'expired';
    }

    console.log('  Status: upcoming (default)');
    return 'upcoming';
  };

  const hasStudentSubmitted = async (examId) => {
    try {
      const submissionsQuery = query(
        collection(db, 'examSubmissions'),
        where('examId', '==', examId),
        where('studentId', '==', studentData.id)
      );
      const submissionSnap = await getDocs(submissionsQuery);
      return !submissionSnap.empty;
    } catch (error) {
      console.error('Error checking submission:', error);
      return false;
    }
  };

  const canTakeExam = (exam) => {
    const status = getExamStatus(exam);
    // Allow taking exam if it's available AND it's online
    // Also allow if teacher explicitly set status to 'in-progress'
    const canTake = (status === 'available' || exam.status === 'in-progress') && exam.isOnline;
    console.log(`Can take exam ${exam.title}:`, {
      status,
      examStatus: exam.status,
      isOnline: exam.isOnline,
      canTake,
      reason: !exam.isOnline ? 'Not an online exam' : 
              status !== 'available' && exam.status !== 'in-progress' ? 'Exam not available' :
              'Can take exam'
    });
    return canTake;
  };

  const startExam = async (exam) => {
    try {
      // Check if already submitted
      const hasSubmitted = await hasStudentSubmitted(exam.id);
      if (hasSubmitted) {
        alert('You have already submitted this exam.');
        return;
      }

      setSelectedExam(exam);
      setTimeRemaining(exam.duration * 60); // Convert minutes to seconds
      setAnswers({});
      setCurrentQuestion(0);
      setExamStarted(true);
      setExamSubmitted(false);
      setShowExamModal(true);
    } catch (error) {
      console.error('Error starting exam:', error);
      alert('Error starting exam. Please try again.');
    }
  };

  const handleAnswerChange = (questionId, answer) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const nextQuestion = () => {
    if (currentQuestion < selectedExam.questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    }
  };

  const previousQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
    }
  };

  const handleSubmitExam = async () => {
    if (examSubmitted) return;

    try {
      console.log('Submitting exam...');
      console.log('Selected exam:', selectedExam);
      console.log('Student data:', studentData);
      console.log('Answers:', answers);
      console.log('Current user:', currentUser);
      
      setExamSubmitted(true);
      
      const submissionData = {
        examId: selectedExam.id,
        studentId: currentUser.uid, // Use currentUser.uid instead of studentData.id
        studentName: `${studentData.firstName || ''} ${studentData.lastName || ''}`.trim() || studentData.name || 'Student',
        studentEmail: studentData.email || currentUser.email,
        answers: answers,
        submittedAt: new Date(),
        timeTaken: selectedExam.duration * 60 - timeRemaining,
        totalQuestions: selectedExam.questions.length,
        attemptedQuestions: Object.keys(answers).length,
        examTitle: selectedExam.title,
        className: selectedExam.className,
        maxMarks: selectedExam.maxMarks
      };

      console.log('Submission data:', submissionData);

      // Calculate score (for objective questions only - text, essay, and short-answer questions need manual grading)
      let correctAnswers = 0;
      let objectiveQuestions = 0;
      selectedExam.questions.forEach(question => {
        if (question.type === 'multiple-choice' && answers[question.id]) {
          objectiveQuestions++;
          if (answers[question.id] === question.correctAnswer) {
            correctAnswers++;
          }
        }
        // Text, essay, and short-answer questions need manual grading
      });

      submissionData.correctAnswers = correctAnswers;
      submissionData.objectiveQuestions = objectiveQuestions;
      
      // For exams with text-based questions, mark as needs manual grading
      const hasTextQuestions = selectedExam.questions.some(q => 
        ['text', 'essay', 'short-answer'].includes(q.type)
      );
      if (hasTextQuestions) {
        submissionData.needsManualGrading = true;
        submissionData.score = 'Pending manual grading';
        submissionData.graded = false;
      } else {
        submissionData.score = Math.round((correctAnswers / objectiveQuestions) * selectedExam.maxMarks);
        submissionData.graded = true;
      }

      console.log('Final submission data with score:', submissionData);

      await addDoc(collection(db, 'examSubmissions'), submissionData);

      alert(`Exam submitted successfully! Your score: ${submissionData.score}/${selectedExam.maxMarks}`);
      setShowExamModal(false);
      setExamStarted(false);
      fetchStudentData(); // Refresh data
    } catch (error) {
      console.error('Error submitting exam:', error);
      alert('Error submitting exam. Please try again.');
      setExamSubmitted(false); // Reset on error
    }
  };

  const getExamStatusColor = (status) => {
    const colors = {
      draft: 'bg-gray-100 text-gray-800',
      upcoming: 'bg-yellow-100 text-yellow-800',
      available: 'bg-green-100 text-green-800',
      expired: 'bg-red-100 text-red-800',
      submitted: 'bg-blue-100 text-blue-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getExamStatusText = (exam) => {
    const status = getExamStatus(exam);
    const statusTexts = {
      draft: 'Draft',
      upcoming: 'Upcoming',
      available: 'Available Now',
      expired: 'Expired',
      submitted: 'Submitted'
    };
    return statusTexts[status] || 'Unknown';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-islamic-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading exams...</p>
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
            <h1 className="text-2xl md:text-3xl font-bold mb-2 font-display">Online Exams</h1>
            <p className="text-islamic-100">Take your scheduled online exams here</p>
          </div>
          <div className="bg-white/20 backdrop-blur-sm rounded-lg px-4 py-2">
            <p className="text-sm font-medium">Total Exams: {exams.length}</p>
          </div>
        </div>
      </div>

      {/* Exams List */}
      <div className="bg-white rounded-xl shadow-md">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">Available Exams</h2>
          <p className="text-sm text-gray-600 mt-1">Exams scheduled for your classes</p>
        </div>
        
        <div className="divide-y divide-gray-200">
          {exams.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-sm font-medium text-gray-900 mb-2">No exams scheduled</h3>
              <p className="text-sm text-gray-500">Your teachers will schedule exams here</p>
            </div>
          ) : (
            exams.map((exam) => {
              console.log('Rendering exam:', exam.title);
              const status = getExamStatus(exam);
              const canTake = canTakeExam(exam);
              
              console.log('Exam render details:', {
                title: exam.title,
                status,
                canTake,
                isOnline: exam.isOnline,
                className: exam.className
              });
              
              return (
                <div key={exam.id} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{exam.title}</h3>
                        {exam.isOnline && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                            <Monitor size={12} />
                            Online
                          </span>
                        )}
                        <span className={`px-2 py-1 text-xs rounded-full ${getExamStatusColor(status)}`}>
                          {getExamStatusText(exam)}
                        </span>
                      </div>
                      
                      <p className="text-gray-600 mb-3">{exam.description}</p>
                      
                      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <Calendar size={16} />
                          <span>{exam.examDate}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock size={16} />
                          <span>{exam.startTime} - {exam.endTime}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Timer size={16} />
                          <span>{exam.duration} minutes</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <BookOpen size={16} />
                          <span>{exam.questions?.length || 0} questions</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Award size={16} />
                          <span>{exam.maxMarks} marks</span>
                        </div>
                      </div>
                      
                      {exam.instructions && (
                        <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-700">
                            <strong>Instructions:</strong> {exam.instructions}
                          </p>
                        </div>
                      )}
                    </div>
                    
                    <div className="ml-6">
                      {canTake ? (
                        <button
                          onClick={() => startExam(exam)}
                          className="flex items-center gap-2 bg-islamic-600 text-white px-4 py-2 rounded-lg hover:bg-islamic-700 transition-colors"
                        >
                          <Play size={16} />
                          Start Exam
                        </button>
                      ) : status === 'upcoming' ? (
                        <button
                          disabled
                          className="flex items-center gap-2 bg-gray-300 text-gray-500 px-4 py-2 rounded-lg cursor-not-allowed"
                        >
                          <Clock size={16} />
                          Not Available
                        </button>
                      ) : status === 'expired' ? (
                        <button
                          disabled
                          className="flex items-center gap-2 bg-gray-300 text-gray-500 px-4 py-2 rounded-lg cursor-not-allowed"
                        >
                          <AlertCircle size={16} />
                          Expired
                        </button>
                      ) : (
                        <button
                          disabled
                          className="flex items-center gap-2 bg-blue-100 text-blue-800 px-4 py-2 rounded-lg cursor-not-allowed"
                        >
                          <CheckCircle size={16} />
                          {exam.isOnline ? 'Submitted' : 'Offline Exam'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Exam Taking Modal */}
      {showExamModal && selectedExam && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            {/* Exam Header */}
            <div className="bg-islamic-600 text-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">{selectedExam.title}</h2>
                  <p className="text-islamic-100">Question {currentQuestion + 1} of {selectedExam.questions.length}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm text-islamic-100">Time Remaining</p>
                    <p className={`text-2xl font-bold ${timeRemaining < 300 ? 'text-red-300' : 'text-white'}`}>
                      {formatTime(timeRemaining)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Question Content */}
            <div className="p-6 max-h-96 overflow-y-auto">
              {selectedExam.questions && selectedExam.questions[currentQuestion] ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-8 h-8 bg-islamic-100 text-islamic-600 rounded-full flex items-center justify-center font-semibold">
                      {currentQuestion + 1}
                    </span>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        {selectedExam.questions[currentQuestion].question}
                      </h3>
                      
                      {/* Debug: Show question structure */}
                      {console.log('Current question:', selectedExam.questions[currentQuestion])}
                      {console.log('Question type:', selectedExam.questions[currentQuestion].type)}
                      {console.log('Question options:', selectedExam.questions[currentQuestion].options)}
                      
                      {selectedExam.questions[currentQuestion].type === 'multiple-choice' && selectedExam.questions[currentQuestion].options ? (
                        <div className="space-y-3">
                          {selectedExam.questions[currentQuestion].options.map((option, index) => (
                            <label
                              key={index}
                              className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                            >
                              <input
                                type="radio"
                                name={`question-${selectedExam.questions[currentQuestion].id}`}
                                value={option}
                                checked={answers[selectedExam.questions[currentQuestion].id] === option}
                                onChange={(e) => handleAnswerChange(selectedExam.questions[currentQuestion].id, e.target.value)}
                                className="w-4 h-4 text-islamic-600"
                              />
                              <span className="text-gray-900">{option}</span>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                          <p className="text-yellow-800">Multiple choice options not available for this question</p>
                          <p className="text-sm text-yellow-600">Question type: {selectedExam.questions[currentQuestion].type}</p>
                          <p className="text-sm text-yellow-600">Options: {JSON.stringify(selectedExam.questions[currentQuestion].options)}</p>
                        </div>
                      )}
                      
                      {selectedExam.questions[currentQuestion].type === 'text' && (
                        <textarea
                          value={answers[selectedExam.questions[currentQuestion].id] || ''}
                          onChange={(e) => handleAnswerChange(selectedExam.questions[currentQuestion].id, e.target.value)}
                          placeholder="Type your answer here..."
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
                          rows={4}
                        />
                      )}
                      
                      {selectedExam.questions[currentQuestion].type === 'essay' && (
                        <div>
                          <textarea
                            value={answers[selectedExam.questions[currentQuestion].id] || ''}
                            onChange={(e) => handleAnswerChange(selectedExam.questions[currentQuestion].id, e.target.value)}
                            placeholder="Write your essay answer here..."
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
                            rows={8}
                          />
                          <p className="text-sm text-gray-500 mt-2">
                            Please provide a detailed answer to the essay question above.
                          </p>
                        </div>
                      )}
                      
                      {selectedExam.questions[currentQuestion].type === 'short-answer' && (
                        <div>
                          <textarea
                            value={answers[selectedExam.questions[currentQuestion].id] || ''}
                            onChange={(e) => handleAnswerChange(selectedExam.questions[currentQuestion].id, e.target.value)}
                            placeholder="Type your short answer here..."
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
                            rows={3}
                          />
                          <p className="text-sm text-gray-500 mt-2">
                            Provide a concise answer to the question above.
                          </p>
                        </div>
                      )}
                      
                      {/* Handle other question types */}
                      {!['multiple-choice', 'text', 'essay', 'short-answer'].includes(selectedExam.questions[currentQuestion].type) && (
                        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                          <p className="text-blue-800">This question type is not yet supported for online answering</p>
                          <p className="text-sm text-blue-600">Type: {selectedExam.questions[currentQuestion].type}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-600">No question available</p>
                  {console.log('Questions array:', selectedExam.questions)}
                  {console.log('Current question index:', currentQuestion)}
                </div>
              )}
            </div>

            {/* Navigation Footer */}
            <div className="border-t border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <button
                  onClick={previousQuestion}
                  disabled={currentQuestion === 0}
                  className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                
                <div className="flex items-center gap-2">
                  {Array.from({ length: selectedExam.questions.length }, (_, i) => (
                    <div
                      key={i}
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium ${
                        i === currentQuestion
                          ? 'bg-islamic-600 text-white'
                          : answers[selectedExam.questions[i]?.id]
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {i + 1}
                    </div>
                  ))}
                </div>
                
                {currentQuestion === selectedExam.questions.length - 1 ? (
                  <button
                    onClick={handleSubmitExam}
                    disabled={examSubmitted}
                    className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
                  >
                    <CheckCircle size={16} />
                    Submit Exam
                  </button>
                ) : (
                  <button
                    onClick={nextQuestion}
                    className="flex items-center gap-2 bg-islamic-600 text-white px-4 py-2 rounded-lg hover:bg-islamic-700"
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentExams;
