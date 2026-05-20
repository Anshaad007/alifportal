import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, addDoc, updateDoc, deleteDoc, query, where } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { CreditCard, Plus, Search, Edit, Trash2, Eye, DollarSign, Calendar, Users, TrendingUp, Filter, Download, AlertCircle, CheckCircle, Clock, Camera, X, Check, AlertTriangle, FileText } from 'lucide-react';

const FeesManagement = () => {
  const [fees, setFees] = useState([]);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [selectedFee, setSelectedFee] = useState(null);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [overdueNotifications, setOverdueNotifications] = useState([]);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [formData, setFormData] = useState({
    studentId: '',
    classId: '',
    feeType: 'tuition',
    amount: '',
    dueDate: '',
    description: '',
    status: 'pending',
    paymentMethod: '',
    paidDate: '',
    transactionId: ''
  });

  const feeTypes = [
    { value: 'tuition', label: 'Tuition Fee' },
    { value: 'admission', label: 'Admission Fee' },
    { value: 'exam', label: 'Exam Fee' },
    { value: 'library', label: 'Library Fee' },
    { value: 'lab', label: 'Lab Fee' },
    { value: 'transport', label: 'Transport Fee' },
    { value: 'uniform', label: 'Uniform Fee' },
    { value: 'books', label: 'Books Fee' },
    { value: 'other', label: 'Other Fee' }
  ];

  const statusOptions = [
    { value: 'pending', label: 'Pending', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'pending_verification', label: 'Pending Verification', color: 'bg-purple-100 text-purple-800' },
    { value: 'paid', label: 'Paid', color: 'bg-green-100 text-green-800' },
    { value: 'overdue', label: 'Overdue', color: 'bg-red-100 text-red-800' },
    { value: 'partial', label: 'Partial', color: 'bg-blue-100 text-blue-800' }
  ];

  const paymentMethods = [
    { value: 'cash', label: 'Cash' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'check', label: 'Check' },
    { value: 'online', label: 'Online Payment' },
    { value: 'card', label: 'Credit/Debit Card' }
  ];

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterFees();
  }, [searchTerm, filterStatus, filterClass, fees]);

  useEffect(() => {
    checkOverdueFees();
  }, [fees]);

  const fetchData = async () => {
    try {
      // Fetch students first
      const studentSnap = await getDocs(collection(db, 'user'));
      const studentsData = studentSnap.docs
        .filter(doc => doc.data().role === 'student')
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
      setStudents(studentsData);

      // Fetch classes
      const classSnap = await getDocs(collection(db, 'classes'));
      const classesData = classSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setClasses(classesData);

      // Fetch fees and enrich with student names
      const feeSnap = await getDocs(collection(db, 'fees'));
      const feesData = feeSnap.docs.map(doc => {
        const feeData = { id: doc.id, ...doc.data() };
        const student = studentsData.find(s => s.id === feeData.studentId);
        const classData = classesData.find(c => c.id === feeData.classId);
        
        return {
          ...feeData,
          studentName: student?.name || student?.email?.split('@')[0] || 'Unknown Student',
          studentEmail: student?.email || 'N/A',
          className: classData?.name || 'N/A'
        };
      });
      setFees(feesData);

      // Fetch payments for verification
      const paymentSnap = await getDocs(collection(db, 'payments'));
      const paymentsData = paymentSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPayments(paymentsData);

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterFees = () => {
    let filtered = fees;

    if (searchTerm) {
      filtered = filtered.filter(fee => 
        fee.studentName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        fee.feeType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        fee.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        fee.transactionId?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterStatus) {
      filtered = filtered.filter(fee => fee.status === filterStatus);
    }

    if (filterClass) {
      filtered = filtered.filter(fee => fee.classId === filterClass);
    }

    return filtered;
  };

  const checkOverdueFees = () => {
    const today = new Date();
    const overdue = fees.filter(fee => {
      if (fee.status === 'paid' || fee.status === 'overdue') return false;
      const dueDate = new Date(fee.dueDate);
      return dueDate < today;
    });

    const notifications = overdue.map(fee => ({
      id: fee.id,
      studentName: fee.studentName,
      feeType: fee.feeType,
      amount: fee.amount,
      dueDate: fee.dueDate,
      daysOverdue: Math.floor((today - new Date(fee.dueDate)) / (1000 * 60 * 60 * 24))
    }));

    setOverdueNotifications(notifications);
  };

  const sendOverdueNotifications = async () => {
    try {
      // In a real app, this would send emails/SMS to students
      const notifications = overdueNotifications.map(notification => ({
        studentId: notification.id,
        studentName: notification.studentName,
        type: 'fee_overdue',
        message: `Your ${notification.feeType} fee of $${notification.amount} is ${notification.daysOverdue} days overdue. Please pay as soon as possible.`,
        createdAt: new Date()
      }));

      // Save notifications to Firestore
      for (const notification of notifications) {
        await addDoc(collection(db, 'notifications'), notification);
      }

      // Update fee status to overdue
      for (const fee of overdueNotifications) {
        const feeRef = doc(db, 'fees', fee.id);
        await updateDoc(feeRef, { status: 'overdue' });
      }

      alert(`Sent ${notifications.length} overdue notifications successfully!`);
      setShowNotificationModal(false);
      fetchData();
    } catch (error) {
      console.error('Error sending notifications:', error);
      alert('Error sending notifications. Please try again.');
    }
  };

  const handleAddFee = async (e) => {
    e.preventDefault();
    try {
      const student = students.find(s => s.id === formData.studentId);
      const classData = classes.find(c => c.id === formData.classId);
      
      const newFee = {
        studentId: formData.studentId,
        studentName: student?.name || 'Unknown Student',
        classId: formData.classId,
        className: classData ? `${classData.grade} - ${classData.section}` : 'Unknown Class',
        feeType: formData.feeType,
        amount: parseFloat(formData.amount),
        dueDate: formData.dueDate,
        description: formData.description,
        status: formData.status,
        paymentMethod: formData.paymentMethod,
        paidDate: formData.paidDate,
        transactionId: formData.transactionId,
        createdBy: 'admin',
        createdAt: new Date()
      };
      
      await addDoc(collection(db, 'fees'), newFee);
      setShowAddModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error adding fee:', error);
    }
  };

  const handleUpdateFee = async (e) => {
    e.preventDefault();
    try {
      const student = students.find(s => s.id === formData.studentId);
      const classData = classes.find(c => c.id === formData.classId);
      
      const feeRef = doc(db, 'fees', selectedFee.id);
      const updateData = {
        studentId: formData.studentId,
        studentName: student?.name || 'Unknown Student',
        classId: formData.classId,
        className: classData ? `${classData.grade} - ${classData.section}` : 'Unknown Class',
        feeType: formData.feeType,
        amount: parseFloat(formData.amount),
        dueDate: formData.dueDate,
        description: formData.description,
        status: formData.status,
        paymentMethod: formData.paymentMethod,
        paidDate: formData.paidDate,
        transactionId: formData.transactionId,
        updatedAt: new Date()
      };
      await updateDoc(feeRef, updateData);
      setShowEditModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error updating fee:', error);
    }
  };

  const handleDeleteFee = async (feeId) => {
    if (window.confirm('Are you sure you want to delete this fee record?')) {
      try {
        await deleteDoc(doc(db, 'fees', feeId));
        fetchData();
      } catch (error) {
        console.error('Error deleting fee:', error);
      }
    }
  };

  // Payment verification functions
  const openVerificationModal = (fee, payment) => {
    setSelectedFee(fee);
    setSelectedPayment(payment);
    setShowVerificationModal(true);
  };

  const closeVerificationModal = () => {
    setShowVerificationModal(false);
    setSelectedFee(null);
    setSelectedPayment(null);
  };

  const handleApprovePayment = async () => {
    if (!selectedFee || !selectedPayment) return;

    try {
      // Update fee status to paid
      const feeRef = doc(db, 'fees', selectedFee.id);
      await updateDoc(feeRef, {
        status: 'paid',
        paidDate: new Date().toISOString(),
        paymentMethod: selectedPayment.paymentMethod,
        transactionId: selectedPayment.transactionId,
        verifiedBy: 'admin', // Would be current admin user
        verifiedAt: new Date().toISOString()
      });

      // Update payment status
      const paymentRef = doc(db, 'payments', selectedPayment.id);
      await updateDoc(paymentRef, {
        status: 'verified',
        verifiedBy: 'admin',
        verifiedAt: new Date().toISOString()
      });

      alert('Payment approved successfully!');
      closeVerificationModal();
      fetchData();
    } catch (error) {
      console.error('Error approving payment:', error);
      alert('Error approving payment. Please try again.');
    }
  };

  const handleRejectPayment = async () => {
    if (!selectedFee || !selectedPayment) return;

    const reason = prompt('Please provide reason for rejection:');
    if (!reason) return;

    try {
      // Update fee status back to pending
      const feeRef = doc(db, 'fees', selectedFee.id);
      await updateDoc(feeRef, {
        status: 'pending',
        rejectionReason: reason,
        rejectedBy: 'admin',
        rejectedAt: new Date().toISOString()
      });

      // Update payment status
      const paymentRef = doc(db, 'payments', selectedPayment.id);
      await updateDoc(paymentRef, {
        status: 'rejected',
        rejectionReason: reason,
        rejectedBy: 'admin',
        rejectedAt: new Date().toISOString()
      });

      alert('Payment rejected successfully!');
      closeVerificationModal();
      fetchData();
    } catch (error) {
      console.error('Error rejecting payment:', error);
      alert('Error rejecting payment. Please try again.');
    }
  };

  const getPendingVerifications = () => {
    return fees.filter(fee => fee.status === 'pending_verification')
      .map(fee => {
        const payment = payments.find(p => p.feeId === fee.id);
        return { ...fee, payment };
      })
      .filter(item => item.payment);
  };

  const handleBulkFeeCreation = async () => {
    if (selectedStudents.length === 0) {
      alert('Please select at least one student');
      return;
    }

    try {
      const bulkFees = selectedStudents.map(studentId => {
        const student = students.find(s => s.id === studentId);
        const classData = classes.find(c => c.id === formData.classId);
        
        return {
          studentId,
          studentName: student?.name || 'Unknown Student',
          classId: formData.classId,
          className: classData ? `${classData.grade} - ${classData.section}` : 'Unknown Class',
          feeType: formData.feeType,
          amount: parseFloat(formData.amount),
          dueDate: formData.dueDate,
          description: formData.description,
          status: 'pending',
          paymentMethod: '',
          paidDate: '',
          transactionId: '',
          createdBy: 'admin',
          createdAt: new Date()
        };
      });

      // Add all fees to Firestore
      await Promise.all(bulkFees.map(fee => addDoc(collection(db, 'fees'), fee)));
      
      setShowBulkModal(false);
      setSelectedStudents([]);
      resetForm();
      fetchData();
      alert(`Successfully created ${bulkFees.length} fee records!`);
    } catch (error) {
      console.error('Error creating bulk fees:', error);
      alert('Error creating bulk fees. Please try again.');
    }
  };

  const resetForm = () => {
    setFormData({
      studentId: '',
      classId: '',
      feeType: 'tuition',
      amount: '',
      dueDate: '',
      description: '',
      status: 'pending',
      paymentMethod: '',
      paidDate: '',
      transactionId: ''
    });
    setSelectedFee(null);
    setSelectedStudents([]);
  };

  const openEditModal = (fee) => {
    setSelectedFee(fee);
    setFormData({
      studentId: fee.studentId || '',
      classId: fee.classId || '',
      feeType: fee.feeType || 'tuition',
      amount: fee.amount?.toString() || '',
      dueDate: fee.dueDate || '',
      description: fee.description || '',
      status: fee.status || 'pending',
      paymentMethod: fee.paymentMethod || '',
      paidDate: fee.paidDate || '',
      transactionId: fee.transactionId || ''
    });
    setShowEditModal(true);
  };

  const openViewModal = (fee) => {
    setSelectedFee(fee);
    setShowViewModal(true);
  };

  const getStatusColor = (status) => {
    const statusObj = statusOptions.find(s => s.value === status);
    return statusObj?.color || 'bg-gray-100 text-gray-800';
  };

  const getStudentName = (studentId) => {
    const student = students.find(s => s.id === studentId);
    return student?.name || 'Unknown Student';
  };

  const getClassName = (classId) => {
    const classData = classes.find(c => c.id === classId);
    return classData ? `${classData.grade} - ${classData.section}` : 'Unknown Class';
  };

  const calculateStats = () => {
    const totalFees = fees.reduce((sum, fee) => sum + (fee.amount || 0), 0);
    const paidFees = fees.filter(fee => fee.status === 'paid').reduce((sum, fee) => sum + (fee.amount || 0), 0);
    const pendingFees = fees.filter(fee => fee.status === 'pending').reduce((sum, fee) => sum + (fee.amount || 0), 0);
    const overdueFees = fees.filter(fee => fee.status === 'overdue').reduce((sum, fee) => sum + (fee.amount || 0), 0);
    
    return { totalFees, paidFees, pendingFees, overdueFees };
  };

  const stats = calculateStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-16 h-16 border-4 border-islamic-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const filteredFees = filterFees();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-islamic-600 to-islamic-700 text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">Fees Management</h1>
            <p className="text-islamic-100">Manage student fees, payments, and financial records</p>
          </div>
          <div className="flex gap-2">
            {getPendingVerifications().length > 0 && (
              <button
                onClick={() => setShowVerificationModal(true)}
                className="bg-purple-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-purple-700 transition-colors flex items-center gap-2"
              >
                <Clock size={20} />
                Pending Verifications ({getPendingVerifications().length})
              </button>
            )}
            {overdueNotifications.length > 0 && (
              <button
                onClick={() => setShowNotificationModal(true)}
                className="bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700 transition-colors flex items-center gap-2"
              >
                <AlertCircle size={20} />
                Send Overdue Notices ({overdueNotifications.length})
              </button>
            )}
            <button
              onClick={() => setShowBulkModal(true)}
              className="bg-white text-islamic-600 px-4 py-2 rounded-lg font-semibold hover:bg-islamic-50 transition-colors flex items-center gap-2"
            >
              <Plus size={20} />
              Bulk Fee
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-white text-islamic-600 px-4 py-2 rounded-lg font-semibold hover:bg-islamic-50 transition-colors flex items-center gap-2"
            >
              <Plus size={20} />
              Add Fee
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard title="Total Fees" value={`$${stats.totalFees.toFixed(2)}`} color="blue" />
        <StatCard title="Paid" value={`$${stats.paidFees.toFixed(2)}`} color="green" />
        <StatCard title="Pending" value={`$${stats.pendingFees.toFixed(2)}`} color="orange" />
        <StatCard title="Overdue" value={`$${stats.overdueFees.toFixed(2)}`} color="red" />
      </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by student, fee type, or transaction ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="">All Status</option>
            {statusOptions.map(status => (
              <option key={status.value} value={status.value}>{status.label}</option>
            ))}
          </select>
          <select
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="">All Classes</option>
            {classes.map(cls => (
              <option key={cls.id} value={cls.id}>{cls.grade} - {cls.section}</option>
            ))}
          </select>
          <button className="px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2">
            <Download size={20} />
            Export
          </button>
        </div>
      </div>

      {/* Fees Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Class</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fee Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredFees.map((fee) => (
                <tr key={fee.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-islamic-100 rounded-full flex items-center justify-center">
                        <Users className="text-islamic-600" size={20} />
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{fee.studentName}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {fee.className}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {feeTypes.find(t => t.value === fee.feeType)?.label || fee.feeType}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${fee.amount?.toFixed(2) || '0.00'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {fee.dueDate || 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(fee.status)}`}>
                      {statusOptions.find(s => s.value === fee.status)?.label || fee.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center gap-2">
                      {fee.status === 'pending_verification' && (
                        <button
                          onClick={() => {
                            const payment = payments.find(p => p.feeId === fee.id);
                            openVerificationModal(fee, payment);
                          }}
                          className="text-purple-600 hover:text-purple-900"
                          title="Verify Payment"
                        >
                          <CheckCircle size={16} />
                        </button>
                      )}
                      <button
                        onClick={() => openViewModal(fee)}
                        className="text-islamic-600 hover:text-islamic-900"
                        title="View"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => openEditModal(fee)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Edit"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteFee(fee.id)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredFees.length === 0 && (
            <div className="text-center py-12">
              <CreditCard className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No fee records found</h3>
              <p className="mt-1 text-sm text-gray-500">Try adjusting your search or add a new fee record</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Fee Modal */}
      {showAddModal && (
        <Modal title="Add New Fee" onClose={() => setShowAddModal(false)}>
          <FeeForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleAddFee}
            onCancel={() => setShowAddModal(false)}
            students={students}
            classes={classes}
            feeTypes={feeTypes}
            statusOptions={statusOptions}
            paymentMethods={paymentMethods}
            isEdit={false}
          />
        </Modal>
      )}

      {/* Edit Fee Modal */}
      {showEditModal && (
        <Modal title="Edit Fee" onClose={() => setShowEditModal(false)}>
          <FeeForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleUpdateFee}
            onCancel={() => setShowEditModal(false)}
            students={students}
            classes={classes}
            feeTypes={feeTypes}
            statusOptions={statusOptions}
            paymentMethods={paymentMethods}
            isEdit={true}
          />
        </Modal>
      )}

      {/* Bulk Fee Modal */}
      {showBulkModal && (
        <Modal title="Create Bulk Fees" onClose={() => setShowBulkModal(false)}>
          <BulkFeeForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleBulkFeeCreation}
            onCancel={() => setShowBulkModal(false)}
            students={students}
            classes={classes}
            feeTypes={feeTypes}
            selectedStudents={selectedStudents}
            setSelectedStudents={setSelectedStudents}
          />
        </Modal>
      )}

      {/* View Fee Modal */}
      {showViewModal && selectedFee && (
        <Modal title="Fee Details" onClose={() => setShowViewModal(false)}>
          <FeeDetails fee={selectedFee} feeTypes={feeTypes} statusOptions={statusOptions} paymentMethods={paymentMethods} />
        </Modal>
      )}

      {/* Overdue Notifications Modal */}
      {showNotificationModal && (
        <Modal title="Send Overdue Notifications" onClose={() => setShowNotificationModal(false)}>
          <div className="space-y-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-800">
                <strong>Warning:</strong> You have {overdueNotifications.length} overdue fee(s). 
                This will send payment reminders to all students with overdue fees.
              </p>
            </div>
            
            <div className="max-h-60 overflow-y-auto">
              <h4 className="font-semibold text-gray-700 mb-2">Overdue Fees:</h4>
              <div className="space-y-2">
                {overdueNotifications.map((notification) => (
                  <div key={notification.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{notification.studentName}</p>
                      <p className="text-sm text-gray-600">{notification.feeType} - ${notification.amount}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-red-600">{notification.daysOverdue} days overdue</p>
                      <p className="text-xs text-gray-500">Due: {notification.dueDate}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                onClick={() => setShowNotificationModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={sendOverdueNotifications}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Send {overdueNotifications.length} Notifications
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Payment Verification Modal */}
      {showVerificationModal && selectedFee && selectedPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800">Payment Verification</h3>
                <button
                  onClick={closeVerificationModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Fee Details */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <FileText size={16} />
                  Fee Details
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Student:</p>
                    <p className="font-medium">{selectedFee.studentName || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Fee Type:</p>
                    <p className="font-medium">{selectedFee.feeType?.replace('_', ' ') || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Amount:</p>
                    <p className="font-medium">${selectedFee.amount || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Due Date:</p>
                    <p className="font-medium">{selectedFee.dueDate || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Payment Details */}
              <div className="bg-blue-50 rounded-lg p-4">
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <DollarSign size={16} />
                  Payment Details
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Transaction ID:</p>
                    <p className="font-medium">{selectedPayment.transactionId || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Amount Paid:</p>
                    <p className="font-medium">${selectedPayment.amountPaid || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Payment Method:</p>
                    <p className="font-medium">{selectedPayment.paymentMethod?.replace('_', ' ') || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Payment Date:</p>
                    <p className="font-medium">
                      {selectedPayment.paymentDate 
                        ? new Date(selectedPayment.paymentDate).toLocaleDateString() 
                        : 'N/A'
                      }
                    </p>
                  </div>
                </div>
                {selectedPayment.notes && (
                  <div className="mt-3">
                    <p className="text-gray-600 text-sm">Notes:</p>
                    <p className="text-sm">{selectedPayment.notes}</p>
                  </div>
                )}
              </div>

              {/* Screenshot Preview */}
              {selectedPayment.screenshotUrl && (
                <div className="bg-green-50 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                    <Camera size={16} />
                    Payment Screenshot
                  </h4>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                    <Camera className="mx-auto text-gray-400 mb-2" size={32} />
                    <p className="text-sm text-gray-600">Screenshot available</p>
                    <p className="text-xs text-gray-500 mt-1">Click to view full image</p>
                  </div>
                </div>
              )}

              {/* Warning */}
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="text-yellow-600 mt-0.5" size={20} />
                  <div>
                    <p className="text-sm font-medium text-yellow-800">Verification Required</p>
                    <p className="text-sm text-yellow-700 mt-1">
                      Please review the payment details and screenshot before approving. 
                      Make sure the transaction ID and amount match the fee requirements.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
              <button
                onClick={handleRejectPayment}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2"
              >
                <X size={16} />
                Reject Payment
              </button>
              <button
                onClick={handleApprovePayment}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
              >
                <Check size={16} />
                Approve Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ title, value, color }) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    orange: 'bg-orange-500',
    red: 'bg-red-500'
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-md">
      <div className="flex items-center">
        <div className={`${colorClasses[color]} p-3 rounded-lg`}>
          <DollarSign className="text-white" size={24} />
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  );
};

const Modal = ({ title, children, onClose }) => (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
    <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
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

const FeeForm = ({ formData, setFormData, onSubmit, onCancel, students, classes, feeTypes, statusOptions, paymentMethods, isEdit }) => (
  <form onSubmit={onSubmit} className="space-y-4">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Student</label>
        <select
          required
          value={formData.studentId}
          onChange={(e) => setFormData({...formData, studentId: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        >
          <option value="">Select Student</option>
          {students.map(student => (
            <option key={student.id} value={student.id}>{student.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
        <select
          required
          value={formData.classId}
          onChange={(e) => setFormData({...formData, classId: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        >
          <option value="">Select Class</option>
          {classes.map(cls => (
            <option key={cls.id} value={cls.id}>{cls.grade} - {cls.section}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Fee Type</label>
        <select
          required
          value={formData.feeType}
          onChange={(e) => setFormData({...formData, feeType: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        >
          {feeTypes.map(type => (
            <option key={type.value} value={type.value}>{type.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($)</label>
        <input
          type="number"
          step="0.01"
          required
          value={formData.amount}
          onChange={(e) => setFormData({...formData, amount: e.target.value})}
          placeholder="0.00"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
        <input
          type="date"
          required
          value={formData.dueDate}
          onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
        <select
          value={formData.status}
          onChange={(e) => setFormData({...formData, status: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        >
          {statusOptions.map(status => (
            <option key={status.value} value={status.value}>{status.label}</option>
          ))}
        </select>
      </div>
      {formData.status === 'paid' && (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
            <select
              value={formData.paymentMethod}
              onChange={(e) => setFormData({...formData, paymentMethod: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
            >
              <option value="">Select Method</option>
              {paymentMethods.map(method => (
                <option key={method.value} value={method.value}>{method.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Paid Date</label>
            <input
              type="date"
              value={formData.paidDate}
              onChange={(e) => setFormData({...formData, paidDate: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Transaction ID</label>
            <input
              type="text"
              value={formData.transactionId}
              onChange={(e) => setFormData({...formData, transactionId: e.target.value})}
              placeholder="Enter transaction ID"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
            />
          </div>
        </>
      )}
      <div className="md:col-span-2">
        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({...formData, description: e.target.value})}
          placeholder="Additional notes about this fee"
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
    </div>
    <div className="flex justify-end gap-3 pt-4">
      <button
        type="button"
        onClick={onCancel}
        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
      >
        Cancel
      </button>
      <button
        type="submit"
        className="px-4 py-2 bg-islamic-600 text-white rounded-lg hover:bg-islamic-700"
      >
        {isEdit ? 'Update Fee' : 'Add Fee'}
      </button>
    </div>
  </form>
);

const BulkFeeForm = ({ formData, setFormData, onSubmit, onCancel, students, classes, feeTypes, selectedStudents, setSelectedStudents }) => {
  const classStudents = formData.classId 
    ? students.filter(student => {
        // In real app, filter by actual class enrollment
        return true; // Mock: all students available
      })
    : [];

  const toggleStudentSelection = (studentId) => {
    setSelectedStudents(prev => 
      prev.includes(studentId) 
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
          <select
            required
            value={formData.classId}
            onChange={(e) => setFormData({...formData, classId: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="">Select Class</option>
            {classes.map(cls => (
              <option key={cls.id} value={cls.id}>{cls.grade} - {cls.section}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Fee Type</label>
          <select
            required
            value={formData.feeType}
            onChange={(e) => setFormData({...formData, feeType: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            {feeTypes.map(type => (
              <option key={type.value} value={type.value}>{type.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($)</label>
          <input
            type="number"
            step="0.01"
            required
            value={formData.amount}
            onChange={(e) => setFormData({...formData, amount: e.target.value})}
            placeholder="0.00"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
          <input
            type="date"
            required
            value={formData.dueDate}
            onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
            placeholder="Additional notes about this fee"
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          />
        </div>
      </div>

      {formData.classId && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Students ({selectedStudents.length} selected)
          </label>
          <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg">
            {classStudents.map(student => (
              <div
                key={student.id}
                onClick={() => toggleStudentSelection(student.id)}
                className={`flex items-center justify-between p-3 border-b cursor-pointer hover:bg-gray-50 ${
                  selectedStudents.includes(student.id) ? 'bg-islamic-50' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selectedStudents.includes(student.id)}
                    onChange={() => toggleStudentSelection(student.id)}
                    className="w-4 h-4 text-islamic-600 border-gray-300 rounded focus:ring-islamic-500"
                  />
                  <div>
                    <p className="font-medium text-gray-900">{student.name}</p>
                    <p className="text-sm text-gray-500">{student.email}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-between items-center pt-4 border-t">
        <span className="text-sm text-gray-600">
          {selectedStudents.length} student(s) selected
        </span>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={onSubmit}
            disabled={selectedStudents.length === 0}
            className="px-4 py-2 bg-islamic-600 text-white rounded-lg hover:bg-islamic-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Create {selectedStudents.length} Fee Records
          </button>
        </div>
      </div>
    </div>
  );
};

const FeeDetails = ({ fee, feeTypes, statusOptions, paymentMethods }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-4 pb-4 border-b border-gray-200">
      <div className="w-16 h-16 bg-islamic-100 rounded-lg flex items-center justify-center">
        <CreditCard className="text-islamic-600" size={32} />
      </div>
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{fee.studentName}</h3>
        <p className="text-sm text-gray-500">Fee ID: {fee.id.slice(-6)}</p>
      </div>
    </div>
    
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <p className="text-sm font-medium text-gray-500">Student</p>
        <p className="text-sm text-gray-900">{fee.studentName}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Class</p>
        <p className="text-sm text-gray-900">{fee.className}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Fee Type</p>
        <p className="text-sm text-gray-900">{feeTypes.find(t => t.value === fee.feeType)?.label || fee.feeType}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Amount</p>
        <p className="text-sm text-gray-900">${fee.amount?.toFixed(2) || '0.00'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Due Date</p>
        <p className="text-sm text-gray-900">{fee.dueDate || 'N/A'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Status</p>
        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
          fee.status === 'paid' 
            ? 'bg-green-100 text-green-800' 
            : fee.status === 'pending'
            ? 'bg-yellow-100 text-yellow-800'
            : fee.status === 'overdue'
            ? 'bg-red-100 text-red-800'
            : 'bg-blue-100 text-blue-800'
        }`}>
          {statusOptions.find(s => s.value === fee.status)?.label || fee.status}
        </span>
      </div>
      {fee.paymentMethod && (
        <div>
          <p className="text-sm font-medium text-gray-500">Payment Method</p>
          <p className="text-sm text-gray-900">{paymentMethods.find(m => m.value === fee.paymentMethod)?.label || fee.paymentMethod}</p>
        </div>
      )}
      {fee.paidDate && (
        <div>
          <p className="text-sm font-medium text-gray-500">Paid Date</p>
          <p className="text-sm text-gray-900">{fee.paidDate}</p>
        </div>
      )}
      {fee.transactionId && (
        <div className="md:col-span-2">
          <p className="text-sm font-medium text-gray-500">Transaction ID</p>
          <p className="text-sm text-gray-900">{fee.transactionId}</p>
        </div>
      )}
      {fee.description && (
        <div className="md:col-span-2">
          <p className="text-sm font-medium text-gray-500">Description</p>
          <p className="text-sm text-gray-900">{fee.description}</p>
        </div>
      )}
    </div>
  </div>
  );

export default FeesManagement;
