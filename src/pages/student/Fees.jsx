import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, getDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { CreditCard, Calendar, Download, Check, AlertCircle, DollarSign, Clock, Filter, Search, Upload, X, Camera, FileText } from 'lucide-react';
import { initiatePayment } from '../../services/razorpay';
import { generateReceiptPDF } from '../../utils/pdfGenerator';

const StudentFees = () => {
  const { currentUser } = useAuth();
  const [studentData, setStudentData] = useState(null);
  const [fees, setFees] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedFee, setSelectedFee] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    transactionId: '',
    amountPaid: '',
    paymentMethod: 'bank_transfer',
    screenshot: null,
    notes: ''
  });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const fetchFeesData = async () => {
      try {
        // Fetch student profile
        // Canonical student profile is stored in 'user/<authUid>'
        const userDocSnap = await getDoc(doc(db, 'user', currentUser.uid));

        if (userDocSnap.exists() && userDocSnap.data()?.role === 'student') {
          const student = { id: userDocSnap.id, ...userDocSnap.data() };
          setStudentData(student);

          // Fetch fees assigned by admin (studentId is Auth UID)
          const feesRef = collection(db, 'fees');
          const feesQuery = query(feesRef, where('studentId', '==', currentUser.uid));
          const feesSnap = await getDocs(feesQuery);
          const feesData = feesSnap.docs.map(doc => ({ 
            id: doc.id, 
            ...doc.data(),
            dueDate: doc.data().dueDate ? new Date(doc.data().dueDate).toLocaleDateString() : 'Not set'
          }));
          setFees(feesData);

          // Fetch payment history (studentId is Auth UID)
          const paymentsRef = collection(db, 'payments');
          const paymentQuery = query(paymentsRef, where('studentId', '==', currentUser.uid));
          const paymentSnap = await getDocs(paymentQuery);
          setPayments(
            paymentSnap.docs
              .map(doc => ({ id: doc.id, ...doc.data() }))
              .sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate))
          );
        } else {
          setStudentData(null);
          setFees([]);
          setPayments([]);
        }
      } catch (error) {
        console.error('Error fetching fees data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (currentUser) {
      fetchFeesData();
    }
  }, [currentUser]);

  const getFilteredFees = () => {
    let filtered = fees;
    
    // Filter by status
    if (filterStatus !== 'all') {
      filtered = filtered.filter(fee => fee.status === filterStatus);
    }
    
    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(fee => 
        fee.feeType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        fee.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        fee.amount?.toString().includes(searchTerm)
      );
    }
    
    return filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  const getFeeStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      paid: 'bg-green-100 text-green-800',
      overdue: 'bg-red-100 text-red-800',
      partial: 'bg-blue-100 text-blue-800',
      pending_verification: 'bg-purple-100 text-purple-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getOverdueFees = () => {
    return fees.filter(fee => fee.status === 'overdue');
  };

  const getPendingFees = () => {
    return fees.filter(fee => fee.status === 'pending');
  };

  const getTotalDue = () => {
    return fees.filter(fee => fee.status !== 'paid').reduce((sum, fee) => sum + (fee.amount || 0), 0);
  };

  const handlePayment = async (fee) => {
    if (!studentData) return;

    try {
      await initiatePayment(
        fee.amount || 0,
        fee.feeType || 'fee',
        studentData,
        fee.id
      );
      
      // Refresh fees after payment
      const feesRef = collection(db, 'fees');
      const feesQuery = query(feesRef, where('studentId', '==', currentUser.uid));
      const feesSnap = await getDocs(feesQuery);
      const feesData = feesSnap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        dueDate: doc.data().dueDate ? new Date(doc.data().dueDate).toLocaleDateString() : 'Not set'
      }));
      setFees(feesData);
    } catch (error) {
      console.error('Error processing payment:', error);
      alert('Error processing payment. Please try again.');
    }
  };

  const openPaymentModal = (fee) => {
    setSelectedFee(fee);
    setPaymentForm({
      transactionId: '',
      amountPaid: fee.amount || '',
      paymentMethod: 'bank_transfer',
      screenshot: null,
      notes: ''
    });
    setShowPaymentModal(true);
  };

  const closePaymentModal = () => {
    setShowPaymentModal(false);
    setSelectedFee(null);
    setPaymentForm({
      transactionId: '',
      amountPaid: '',
      paymentMethod: 'bank_transfer',
      screenshot: null,
      notes: ''
    });
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB');
        return;
      }
      if (!file.type.startsWith('image/')) {
        alert('Please upload an image file');
        return;
      }
      setPaymentForm(prev => ({
        ...prev,
        screenshot: file
      }));
    }
  };

  const handleSubmitPayment = async () => {
    if (!paymentForm.transactionId || !paymentForm.amountPaid) {
      alert('Please fill in all required fields');
      return;
    }

    setUploading(true);
    try {
      // Create payment record
      const paymentData = {
        studentId: currentUser.uid,
        feeId: selectedFee.id,
        transactionId: paymentForm.transactionId,
        amountPaid: parseFloat(paymentForm.amountPaid),
        paymentMethod: paymentForm.paymentMethod,
        notes: paymentForm.notes,
        paymentDate: new Date().toISOString(),
        status: 'pending_verification',
        screenshotUrl: null // Will be updated after file upload
      };

      // Add payment record
      const paymentRef = await addDoc(collection(db, 'payments'), paymentData);

      // Update fee status to pending_verification
      const feeRef = doc(db, 'fees', selectedFee.id);
      await updateDoc(feeRef, {
        status: 'pending_verification',
        lastPaymentDate: new Date().toISOString(),
        paymentReference: paymentForm.transactionId
      });

      // TODO: Upload screenshot to storage and update payment record
      // For now, we'll just store the record without the image

      // Refresh data
      const feesRef = collection(db, 'fees');
      const feesQuery = query(feesRef, where('studentId', '==', currentUser.uid));
      const feesSnap = await getDocs(feesQuery);
      const feesData = feesSnap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        dueDate: doc.data().dueDate ? new Date(doc.data().dueDate).toLocaleDateString() : 'Not set'
      }));
      setFees(feesData);

      alert('Payment details submitted successfully! Your payment will be verified by the administration.');
      closePaymentModal();
    } catch (error) {
      console.error('Error submitting payment:', error);
      alert('Error submitting payment details. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-islamic-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading fees...</p>
        </div>
      </div>
    );
  }

  const filteredFees = getFilteredFees();
  const overdueFees = getOverdueFees();
  const pendingFees = getPendingFees();
  const totalDue = getTotalDue();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-islamic-600 to-islamic-700 text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-2 font-display">Fee Management</h1>
            <p className="text-islamic-100">View and manage your fee payments</p>
          </div>
          <div className="bg-white/20 backdrop-blur-sm rounded-lg px-4 py-2">
            <p className="text-sm font-medium">Total Due: ${totalDue}</p>
          </div>
        </div>
      </div>

      {/* Fee Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-6 shadow-md">
          <div className="flex items-center">
            <div className="bg-yellow-500 p-3 rounded-lg">
              <Clock className="text-white" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending Fees</p>
              <p className="text-2xl font-bold text-gray-900">{pendingFees.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-md">
          <div className="flex items-center">
            <div className="bg-red-500 p-3 rounded-lg">
              <AlertCircle className="text-white" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Overdue Fees</p>
              <p className="text-2xl font-bold text-gray-900">{overdueFees.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-md">
          <div className="flex items-center">
            <div className="bg-green-500 p-3 rounded-lg">
              <Check className="text-white" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Paid Fees</p>
              <p className="text-2xl font-bold text-gray-900">{fees.filter(f => f.status === 'paid').length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-md">
          <div className="flex items-center">
            <div className="bg-islamic-600 p-3 rounded-lg">
              <DollarSign className="text-white" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Amount</p>
              <p className="text-2xl font-bold text-gray-900">${totalDue}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Alerts for Due/Overdue Fees */}
      {overdueFees.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="text-red-600" size={24} />
            <div>
              <h3 className="text-red-800 font-semibold">Payment Overdue</h3>
              <p className="text-red-600 text-sm">
                You have {overdueFees.length} overdue fee(s). Total amount: ${overdueFees.reduce((sum, fee) => sum + (fee.amount || 0), 0)}. Please pay immediately to avoid late fees.
              </p>
            </div>
          </div>
        </div>
      )}

      {pendingFees.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <Clock className="text-yellow-600" size={24} />
            <div>
              <h3 className="text-yellow-800 font-semibold">Payment Pending</h3>
              <p className="text-yellow-600 text-sm">
                You have {pendingFees.length} pending fee(s). Total amount: ${pendingFees.reduce((sum, fee) => sum + (fee.amount || 0), 0)}. Please pay before the due date.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Search and Filter */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search fees by type, description, or amount..."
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
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
            <option value="paid">Paid</option>
          </select>
        </div>
      </div>

      {/* Fees Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">Fee Details</h2>
          <p className="text-sm text-gray-600 mt-1">Fees assigned by school administration</p>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fee Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredFees.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <CreditCard className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <h3 className="text-sm font-medium text-gray-900 mb-2">No fees found</h3>
                    <p className="text-sm text-gray-500">No fees have been assigned to you yet</p>
                  </td>
                </tr>
              ) : (
                filteredFees.map((fee) => (
                  <tr key={fee.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <CreditCard className="text-islamic-600 mr-2" size={16} />
                        <span className="text-sm font-medium text-gray-900 capitalize">
                          {fee.feeType?.replace('_', ' ') || 'Other'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{fee.description || 'No description'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-gray-900">${fee.amount || 0}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-900">
                        <Calendar className="mr-2" size={16} />
                        {fee.dueDate}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getFeeStatusColor(fee.status)}`}>
                        {fee.status || 'pending'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {fee.status === 'pending' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handlePayment(fee)}
                            className="bg-islamic-600 text-white px-3 py-1 rounded text-xs hover:bg-islamic-700 transition-colors"
                          >
                            Pay Online
                          </button>
                          <button
                            onClick={() => openPaymentModal(fee)}
                            className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700 transition-colors"
                          >
                            Record Payment
                          </button>
                        </div>
                      )}
                      {fee.status === 'pending_verification' && (
                        <span className="text-purple-600 text-xs font-medium">
                          Awaiting Verification
                        </span>
                      )}
                      {fee.status === 'paid' && (
                        <button
                          onClick={() => generateReceiptPDF(fee)}
                          className="text-islamic-600 hover:text-islamic-900 text-xs"
                        >
                          <Download size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment History */}
      {payments.length > 0 && (
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800">Payment History</h2>
            <p className="text-sm text-gray-600 mt-1">Your previous payment records</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Method</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Transaction ID</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 capitalize">
                      {payment.planType || payment.feeType || 'Other'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                      ${payment.amount || 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {payment.paymentMethod || 'Online'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {payment.transactionId || 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payment Recording Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800">Record Payment</h3>
                <button
                  onClick={closePaymentModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X size={20} />
                </button>
              </div>
              <p className="text-sm text-gray-600 mt-2">
                Provide payment details for: {selectedFee?.feeType?.replace('_', ' ') || 'Fee'} - ${selectedFee?.amount}
              </p>
            </div>

            <div className="p-6 space-y-4">
              {/* Transaction ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Transaction ID <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={paymentForm.transactionId}
                  onChange={(e) => setPaymentForm(prev => ({ ...prev, transactionId: e.target.value }))}
                  placeholder="Enter transaction reference number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
                  required
                />
              </div>

              {/* Amount Paid */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Amount Paid <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={paymentForm.amountPaid}
                  onChange={(e) => setPaymentForm(prev => ({ ...prev, amountPaid: e.target.value }))}
                  placeholder="Enter amount paid"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
                  required
                />
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Method
                </label>
                <select
                  value={paymentForm.paymentMethod}
                  onChange={(e) => setPaymentForm(prev => ({ ...prev, paymentMethod: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
                >
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="cash">Cash</option>
                  <option value="check">Check</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Screenshot Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Screenshot
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                  {paymentForm.screenshot ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-full mx-auto">
                        <Check className="text-green-600" size={24} />
                      </div>
                      <p className="text-sm text-gray-600">{paymentForm.screenshot.name}</p>
                      <button
                        onClick={() => setPaymentForm(prev => ({ ...prev, screenshot: null }))}
                        className="text-red-600 text-sm hover:text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Camera className="mx-auto text-gray-400" size={32} />
                      <label className="cursor-pointer">
                        <span className="text-islamic-600 hover:text-islamic-700 text-sm font-medium">
                          Upload Screenshot
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                      <p className="text-xs text-gray-500">PNG, JPG up to 5MB</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Notes
                </label>
                <textarea
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Any additional information about the payment"
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
              <button
                onClick={closePaymentModal}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitPayment}
                disabled={uploading}
                className="px-4 py-2 bg-islamic-600 text-white rounded-lg hover:bg-islamic-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {uploading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Upload size={16} />
                    Submit Payment
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentFees;
