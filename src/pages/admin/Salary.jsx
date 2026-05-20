import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, addDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { DollarSign, Plus, Search, Edit, Trash2, Eye, Calendar, Users, TrendingUp, Filter, Download, AlertCircle, CheckCircle, Clock, CreditCard } from 'lucide-react';

const SalaryManagement = () => {
  const [salaries, setSalaries] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [selectedSalary, setSelectedSalary] = useState(null);
  const [selectedTeachers, setSelectedTeachers] = useState([]);
  const [formData, setFormData] = useState({
    teacherId: '',
    baseSalary: '',
    allowance: '',
    deduction: '',
    bonus: '',
    overtime: '',
    month: '',
    year: '',
    paymentDate: '',
    paymentMethod: '',
    status: 'pending',
    notes: ''
  });

  const paymentMethods = [
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'cash', label: 'Cash' },
    { value: 'check', label: 'Check' },
    { value: 'online', label: 'Online Payment' }
  ];

  const statusOptions = [
    { value: 'pending', label: 'Pending', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'paid', label: 'Paid', color: 'bg-green-100 text-green-800' },
    { value: 'processing', label: 'Processing', color: 'bg-blue-100 text-blue-800' },
    { value: 'cancelled', label: 'Cancelled', color: 'bg-red-100 text-red-800' }
  ];

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterSalaries();
  }, [searchTerm, filterStatus, filterMonth, salaries]);

  const fetchData = async () => {
    try {
      // Fetch salaries
      const salarySnap = await getDocs(collection(db, 'salaries'));
      const salariesData = salarySnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setSalaries(salariesData);

      // Fetch teachers
      const teacherSnap = await getDocs(collection(db, 'user'));
      const teachersData = teacherSnap.docs
        .filter(doc => doc.data().role === 'teacher')
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
      setTeachers(teachersData);

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterSalaries = () => {
    let filtered = salaries;

    if (searchTerm) {
      filtered = filtered.filter(salary => 
        salary.teacherName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        salary.notes?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterStatus) {
      filtered = filtered.filter(salary => salary.status === filterStatus);
    }

    if (filterMonth) {
      filtered = filtered.filter(salary => salary.month === filterMonth);
    }

    return filtered;
  };

  const calculateNetSalary = () => {
    const base = parseFloat(formData.baseSalary) || 0;
    const allowance = parseFloat(formData.allowance) || 0;
    const bonus = parseFloat(formData.bonus) || 0;
    const overtime = parseFloat(formData.overtime) || 0;
    const deduction = parseFloat(formData.deduction) || 0;
    
    return base + allowance + bonus + overtime - deduction;
  };

  const handleAddSalary = async (e) => {
    e.preventDefault();
    try {
      const teacher = teachers.find(t => t.id === formData.teacherId);
      
      const newSalary = {
        teacherId: formData.teacherId,
        teacherName: teacher?.name || 'Unknown Teacher',
        teacherEmail: teacher?.email || '',
        baseSalary: parseFloat(formData.baseSalary),
        allowance: parseFloat(formData.allowance) || 0,
        deduction: parseFloat(formData.deduction) || 0,
        bonus: parseFloat(formData.bonus) || 0,
        overtime: parseFloat(formData.overtime) || 0,
        netSalary: calculateNetSalary(),
        month: formData.month,
        year: formData.year,
        paymentDate: formData.paymentDate,
        paymentMethod: formData.paymentMethod,
        status: formData.status,
        notes: formData.notes,
        createdBy: 'admin',
        createdAt: new Date()
      };
      
      await addDoc(collection(db, 'salaries'), newSalary);
      setShowAddModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error adding salary:', error);
    }
  };

  const handleUpdateSalary = async (e) => {
    e.preventDefault();
    try {
      const teacher = teachers.find(t => t.id === formData.teacherId);
      
      const salaryRef = doc(db, 'salaries', selectedSalary.id);
      const updateData = {
        teacherId: formData.teacherId,
        teacherName: teacher?.name || 'Unknown Teacher',
        teacherEmail: teacher?.email || '',
        baseSalary: parseFloat(formData.baseSalary),
        allowance: parseFloat(formData.allowance) || 0,
        deduction: parseFloat(formData.deduction) || 0,
        bonus: parseFloat(formData.bonus) || 0,
        overtime: parseFloat(formData.overtime) || 0,
        netSalary: calculateNetSalary(),
        month: formData.month,
        year: formData.year,
        paymentDate: formData.paymentDate,
        paymentMethod: formData.paymentMethod,
        status: formData.status,
        notes: formData.notes,
        updatedAt: new Date()
      };
      await updateDoc(salaryRef, updateData);
      setShowEditModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      console.error('Error updating salary:', error);
    }
  };

  const handleDeleteSalary = async (salaryId) => {
    if (window.confirm('Are you sure you want to delete this salary record?')) {
      try {
        await deleteDoc(doc(db, 'salaries', salaryId));
        fetchData();
      } catch (error) {
        console.error('Error deleting salary:', error);
      }
    }
  };

  const handleBulkSalaryCreation = async () => {
    if (selectedTeachers.length === 0) {
      alert('Please select at least one teacher');
      return;
    }

    try {
      const bulkSalaries = selectedTeachers.map(teacherId => {
        const teacher = teachers.find(t => t.id === teacherId);
        
        return {
          teacherId,
          teacherName: teacher?.name || 'Unknown Teacher',
          teacherEmail: teacher?.email || '',
          baseSalary: parseFloat(formData.baseSalary),
          allowance: parseFloat(formData.allowance) || 0,
          deduction: parseFloat(formData.deduction) || 0,
          bonus: parseFloat(formData.bonus) || 0,
          overtime: parseFloat(formData.overtime) || 0,
          netSalary: calculateNetSalary(),
          month: formData.month,
          year: formData.year,
          paymentDate: formData.paymentDate,
          paymentMethod: formData.paymentMethod,
          status: 'pending',
          notes: formData.notes,
          createdBy: 'admin',
          createdAt: new Date()
        };
      });

      // Add all salaries to Firestore
      await Promise.all(bulkSalaries.map(salary => addDoc(collection(db, 'salaries'), salary)));
      
      setShowBulkModal(false);
      setSelectedTeachers([]);
      resetForm();
      fetchData();
      alert(`Successfully created ${bulkSalaries.length} salary records!`);
    } catch (error) {
      console.error('Error creating bulk salaries:', error);
      alert('Error creating bulk salaries. Please try again.');
    }
  };

  const resetForm = () => {
    setFormData({
      teacherId: '',
      baseSalary: '',
      allowance: '',
      deduction: '',
      bonus: '',
      overtime: '',
      month: '',
      year: '',
      paymentDate: '',
      paymentMethod: '',
      status: 'pending',
      notes: ''
    });
    setSelectedSalary(null);
    setSelectedTeachers([]);
  };

  const openEditModal = (salary) => {
    setSelectedSalary(salary);
    setFormData({
      teacherId: salary.teacherId || '',
      baseSalary: salary.baseSalary?.toString() || '',
      allowance: salary.allowance?.toString() || '',
      deduction: salary.deduction?.toString() || '',
      bonus: salary.bonus?.toString() || '',
      overtime: salary.overtime?.toString() || '',
      month: salary.month || '',
      year: salary.year || '',
      paymentDate: salary.paymentDate || '',
      paymentMethod: salary.paymentMethod || '',
      status: salary.status || 'pending',
      notes: salary.notes || ''
    });
    setShowEditModal(true);
  };

  const openViewModal = (salary) => {
    setSelectedSalary(salary);
    setShowViewModal(true);
  };

  const getStatusColor = (status) => {
    const statusObj = statusOptions.find(s => s.value === status);
    return statusObj?.color || 'bg-gray-100 text-gray-800';
  };

  const calculateStats = () => {
    const totalSalaries = salaries.reduce((sum, salary) => sum + (salary.netSalary || 0), 0);
    const paidSalaries = salaries.filter(salary => salary.status === 'paid').reduce((sum, salary) => sum + (salary.netSalary || 0), 0);
    const pendingSalaries = salaries.filter(salary => salary.status === 'pending').reduce((sum, salary) => sum + (salary.netSalary || 0), 0);
    
    return { totalSalaries, paidSalaries, pendingSalaries };
  };

  const stats = calculateStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-16 h-16 border-4 border-islamic-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const filteredSalaries = filterSalaries();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-islamic-600 to-islamic-700 text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">Salary Management</h1>
            <p className="text-islamic-100">Manage teacher salaries and payments</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowBulkModal(true)}
              className="bg-white text-islamic-600 px-4 py-2 rounded-lg font-semibold hover:bg-islamic-50 transition-colors flex items-center gap-2"
            >
              <Plus size={20} />
              Bulk Salary
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-white text-islamic-600 px-4 py-2 rounded-lg font-semibold hover:bg-islamic-50 transition-colors flex items-center gap-2"
            >
              <Plus size={20} />
              Add Salary
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard title="Total Salaries" value={`$${stats.totalSalaries.toFixed(2)}`} color="blue" />
        <StatCard title="Paid" value={`$${stats.paidSalaries.toFixed(2)}`} color="green" />
        <StatCard title="Pending" value={`$${stats.pendingSalaries.toFixed(2)}`} color="orange" />
        <StatCard title="Teachers" value={teachers.length} color="purple" />
      </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by teacher name..."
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
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="">All Months</option>
            {months.map(month => (
              <option key={month} value={month}>{month}</option>
            ))}
          </select>
          <button className="px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2">
            <Download size={20} />
            Export
          </button>
        </div>
      </div>

      {/* Salaries Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Teacher</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Period</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Base Salary</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Net Salary</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredSalaries.map((salary) => (
                <tr key={salary.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-islamic-100 rounded-full flex items-center justify-center">
                        <Users className="text-islamic-600" size={20} />
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{salary.teacherName}</div>
                        <div className="text-sm text-gray-500">{salary.teacherEmail}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {salary.month} {salary.year}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${salary.baseSalary?.toFixed(2) || '0.00'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    ${salary.netSalary?.toFixed(2) || '0.00'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {salary.paymentDate || 'Not set'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(salary.status)}`}>
                      {statusOptions.find(s => s.value === salary.status)?.label || salary.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openViewModal(salary)}
                        className="text-islamic-600 hover:text-islamic-900"
                        title="View"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => openEditModal(salary)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Edit"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteSalary(salary.id)}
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
          {filteredSalaries.length === 0 && (
            <div className="text-center py-12">
              <DollarSign className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No salary records found</h3>
              <p className="mt-1 text-sm text-gray-500">Try adjusting your search or add a new salary record</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Salary Modal */}
      {showAddModal && (
        <Modal title="Add New Salary" onClose={() => setShowAddModal(false)}>
          <SalaryForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleAddSalary}
            onCancel={() => setShowAddModal(false)}
            teachers={teachers}
            paymentMethods={paymentMethods}
            statusOptions={statusOptions}
            months={months}
            calculateNetSalary={calculateNetSalary}
            isEdit={false}
          />
        </Modal>
      )}

      {/* Edit Salary Modal */}
      {showEditModal && (
        <Modal title="Edit Salary" onClose={() => setShowEditModal(false)}>
          <SalaryForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleUpdateSalary}
            onCancel={() => setShowEditModal(false)}
            teachers={teachers}
            paymentMethods={paymentMethods}
            statusOptions={statusOptions}
            months={months}
            calculateNetSalary={calculateNetSalary}
            isEdit={true}
          />
        </Modal>
      )}

      {/* Bulk Salary Modal */}
      {showBulkModal && (
        <Modal title="Create Bulk Salaries" onClose={() => setShowBulkModal(false)}>
          <BulkSalaryForm 
            formData={formData} 
            setFormData={setFormData} 
            onSubmit={handleBulkSalaryCreation}
            onCancel={() => setShowBulkModal(false)}
            teachers={teachers}
            paymentMethods={paymentMethods}
            months={months}
            selectedTeachers={selectedTeachers}
            setSelectedTeachers={setSelectedTeachers}
            calculateNetSalary={calculateNetSalary}
          />
        </Modal>
      )}

      {/* View Salary Modal */}
      {showViewModal && selectedSalary && (
        <Modal title="Salary Details" onClose={() => setShowViewModal(false)}>
          <SalaryDetails salary={selectedSalary} paymentMethods={paymentMethods} statusOptions={statusOptions} />
        </Modal>
      )}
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

const SalaryForm = ({ formData, setFormData, onSubmit, onCancel, teachers, paymentMethods, statusOptions, months, calculateNetSalary, isEdit }) => (
  <form onSubmit={onSubmit} className="space-y-4">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Teacher</label>
        <select
          required
          value={formData.teacherId}
          onChange={(e) => setFormData({...formData, teacherId: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        >
          <option value="">Select Teacher</option>
          {teachers.map(teacher => (
            <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Month</label>
        <select
          required
          value={formData.month}
          onChange={(e) => setFormData({...formData, month: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        >
          <option value="">Select Month</option>
          {months.map(month => (
            <option key={month} value={month}>{month}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
        <input
          type="number"
          required
          value={formData.year}
          onChange={(e) => setFormData({...formData, year: e.target.value})}
          placeholder="2024"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Base Salary ($)</label>
        <input
          type="number"
          step="0.01"
          required
          value={formData.baseSalary}
          onChange={(e) => setFormData({...formData, baseSalary: e.target.value})}
          placeholder="0.00"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Allowance ($)</label>
        <input
          type="number"
          step="0.01"
          value={formData.allowance}
          onChange={(e) => setFormData({...formData, allowance: e.target.value})}
          placeholder="0.00"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Bonus ($)</label>
        <input
          type="number"
          step="0.01"
          value={formData.bonus}
          onChange={(e) => setFormData({...formData, bonus: e.target.value})}
          placeholder="0.00"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Overtime ($)</label>
        <input
          type="number"
          step="0.01"
          value={formData.overtime}
          onChange={(e) => setFormData({...formData, overtime: e.target.value})}
          placeholder="0.00"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Deduction ($)</label>
        <input
          type="number"
          step="0.01"
          value={formData.deduction}
          onChange={(e) => setFormData({...formData, deduction: e.target.value})}
          placeholder="0.00"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Payment Date</label>
        <input
          type="date"
          value={formData.paymentDate}
          onChange={(e) => setFormData({...formData, paymentDate: e.target.value})}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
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
      <div className="md:col-span-2">
        <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
        <textarea
          value={formData.notes}
          onChange={(e) => setFormData({...formData, notes: e.target.value})}
          placeholder="Additional notes about this salary"
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
        />
      </div>
    </div>
    
    {/* Net Salary Display */}
    <div className="bg-islamic-50 p-4 rounded-lg">
      <div className="flex justify-between items-center">
        <span className="text-lg font-semibold text-islamic-900">Net Salary:</span>
        <span className="text-2xl font-bold text-islamic-600">${calculateNetSalary().toFixed(2)}</span>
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
        {isEdit ? 'Update Salary' : 'Add Salary'}
      </button>
    </div>
  </form>
);

const BulkSalaryForm = ({ formData, setFormData, onSubmit, onCancel, teachers, paymentMethods, months, selectedTeachers, setSelectedTeachers, calculateNetSalary }) => {
  const toggleTeacherSelection = (teacherId) => {
    setSelectedTeachers(prev => 
      prev.includes(teacherId) 
        ? prev.filter(id => id !== teacherId)
        : [...prev, teacherId]
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Month</label>
          <select
            required
            value={formData.month}
            onChange={(e) => setFormData({...formData, month: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          >
            <option value="">Select Month</option>
            {months.map(month => (
              <option key={month} value={month}>{month}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
          <input
            type="number"
            required
            value={formData.year}
            onChange={(e) => setFormData({...formData, year: e.target.value})}
            placeholder="2024"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Base Salary ($)</label>
          <input
            type="number"
            step="0.01"
            required
            value={formData.baseSalary}
            onChange={(e) => setFormData({...formData, baseSalary: e.target.value})}
            placeholder="0.00"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Payment Date</label>
          <input
            type="date"
            value={formData.paymentDate}
            onChange={(e) => setFormData({...formData, paymentDate: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          />
        </div>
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
          <label className="block text-sm font-medium text-gray-700 mb-1">Allowance ($)</label>
          <input
            type="number"
            step="0.01"
            value={formData.allowance}
            onChange={(e) => setFormData({...formData, allowance: e.target.value})}
            placeholder="0.00"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Bonus ($)</label>
          <input
            type="number"
            step="0.01"
            value={formData.bonus}
            onChange={(e) => setFormData({...formData, bonus: e.target.value})}
            placeholder="0.00"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Deduction ($)</label>
          <input
            type="number"
            step="0.01"
            value={formData.deduction}
            onChange={(e) => setFormData({...formData, deduction: e.target.value})}
            placeholder="0.00"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-islamic-500 focus:border-transparent"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Teachers ({selectedTeachers.length} selected)
        </label>
        <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg">
          {teachers.map(teacher => (
            <div
              key={teacher.id}
              onClick={() => toggleTeacherSelection(teacher.id)}
              className={`flex items-center justify-between p-3 border-b cursor-pointer hover:bg-gray-50 ${
                selectedTeachers.includes(teacher.id) ? 'bg-islamic-50' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={selectedTeachers.includes(teacher.id)}
                  onChange={() => toggleTeacherSelection(teacher.id)}
                  className="w-4 h-4 text-islamic-600 border-gray-300 rounded focus:ring-islamic-500"
                />
                <div>
                  <p className="font-medium text-gray-900">{teacher.name}</p>
                  <p className="text-sm text-gray-500">{teacher.email}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Net Salary Display */}
      <div className="bg-islamic-50 p-4 rounded-lg">
        <div className="flex justify-between items-center">
          <span className="text-lg font-semibold text-islamic-900">Net Salary per Teacher:</span>
          <span className="text-2xl font-bold text-islamic-600">${calculateNetSalary().toFixed(2)}</span>
        </div>
      </div>

      <div className="flex justify-between items-center pt-4 border-t">
        <span className="text-sm text-gray-600">
          Total: ${selectedTeachers.length > 0 ? (calculateNetSalary() * selectedTeachers.length).toFixed(2) : '0.00'} 
          ({selectedTeachers.length} teachers)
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
            disabled={selectedTeachers.length === 0}
            className="px-4 py-2 bg-islamic-600 text-white rounded-lg hover:bg-islamic-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Create {selectedTeachers.length} Salary Records
          </button>
        </div>
      </div>
    </div>
  );
};

const SalaryDetails = ({ salary, paymentMethods, statusOptions }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-4 pb-4 border-b border-gray-200">
      <div className="w-16 h-16 bg-islamic-100 rounded-lg flex items-center justify-center">
        <DollarSign className="text-islamic-600" size={32} />
      </div>
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{salary.teacherName}</h3>
        <p className="text-sm text-gray-500">Salary ID: {salary.id.slice(-6)}</p>
      </div>
    </div>
    
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <p className="text-sm font-medium text-gray-500">Teacher</p>
        <p className="text-sm text-gray-900">{salary.teacherName}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Period</p>
        <p className="text-sm text-gray-900">{salary.month} {salary.year}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Base Salary</p>
        <p className="text-sm text-gray-900">${salary.baseSalary?.toFixed(2) || '0.00'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Allowance</p>
        <p className="text-sm text-gray-900">${salary.allowance?.toFixed(2) || '0.00'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Bonus</p>
        <p className="text-sm text-gray-900">${salary.bonus?.toFixed(2) || '0.00'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Overtime</p>
        <p className="text-sm text-gray-900">${salary.overtime?.toFixed(2) || '0.00'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Deduction</p>
        <p className="text-sm text-gray-900">${salary.deduction?.toFixed(2) || '0.00'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Net Salary</p>
        <p className="text-lg font-bold text-islamic-600">${salary.netSalary?.toFixed(2) || '0.00'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Payment Date</p>
        <p className="text-sm text-gray-900">{salary.paymentDate || 'Not set'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Payment Method</p>
        <p className="text-sm text-gray-900">{paymentMethods.find(m => m.value === salary.paymentMethod)?.label || 'Not set'}</p>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">Status</p>
        <span className={`px-2 py-1 text-xs rounded-full font-medium ${
          salary.status === 'paid' 
            ? 'bg-green-100 text-green-800' 
            : salary.status === 'pending'
            ? 'bg-yellow-100 text-yellow-800'
            : salary.status === 'processing'
            ? 'bg-blue-100 text-blue-800'
            : 'bg-red-100 text-red-800'
        }`}>
          {statusOptions.find(s => s.value === salary.status)?.label || salary.status}
        </span>
      </div>
      {salary.notes && (
        <div className="md:col-span-2">
          <p className="text-sm font-medium text-gray-500">Notes</p>
          <p className="text-sm text-gray-900">{salary.notes}</p>
        </div>
      )}
    </div>
  </div>
);

export default SalaryManagement;
