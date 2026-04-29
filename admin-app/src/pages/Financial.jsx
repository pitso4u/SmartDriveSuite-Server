import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  DollarSign, 
  CreditCard,
  Receipt,
  TrendingUp,
  TrendingDown,
  Calendar,
  User,
  Package,
  AlertCircle
} from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';

export default function Financial() {
  const [activeTab, setActiveTab] = useState('combined');
  const [enrollments, setEnrollments] = useState([]);
  const [payments, setPayments] = useState([]);
  const [dailyCashups, setDailyCashups] = useState([]);
  const [learners, setLearners] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    learner_id: '',
    package_id: '',
    license_code: 'Code 08',
    total_lessons_purchased: 0,
    total_amount: 0,
    enrollment_date: new Date().toISOString().split('T')[0],
    status: 'Active'
  });
  const [paymentFormData, setPaymentFormData] = useState({
    enrollment_id: '',
    amount: '',
    payment_method: 'Cash',
    payment_date: new Date().toISOString().split('T')[0],
    receipt_number: '',
    notes: ''
  });
  const [cashupFormData, setCashupFormData] = useState({
    cashup_date: new Date().toISOString().split('T')[0],
    opening_balance: '',
    total_cash_received: '',
    total_eft_received: '',
    total_card_received: '',
    total_expenses: '',
    notes: ''
  });

  useEffect(() => {
    fetchData();
    fetchLearners();
    fetchPackages();
  }, [activeTab]);

  // Fetch enrollments when opening payment form
  useEffect(() => {
    if (showForm && activeTab === 'payments') {
      fetchEnrollmentsForPayment();
    }
  }, [showForm, activeTab]);

  const fetchEnrollmentsForPayment = async () => {
    try {
      const response = await endpoints.enrollments.getAll();
      const enrollmentsData = response.data?.data || response.data || [];
      setEnrollments(Array.isArray(enrollmentsData) ? enrollmentsData : []);
    } catch (error) {
      console.error('Error fetching enrollments:', error);
    }
  };

  const fetchLearners = async () => {
    try {
      const response = await endpoints.learners.getAll();
      const learnersData = response.data?.data || response.data || [];
      setLearners(Array.isArray(learnersData) ? learnersData : []);
    } catch (error) {
      console.error('Error fetching learners:', error);
    }
  };

  const fetchPackages = async () => {
    try {
      // Fetch from course pricing (which has the actual driving school packages)
      const response = await endpoints.coursePricing.getAll();
      const packagesData = response.data?.data || response.data || [];
      setPackages(Array.isArray(packagesData) ? packagesData : []);
    } catch (error) {
      console.error('Error fetching packages:', error);
      // Fallback to old packages endpoint if course pricing fails
      try {
        const fallbackResponse = await endpoints.packages.getAll();
        const fallbackData = fallbackResponse.data?.data || fallbackResponse.data || [];
        setPackages(Array.isArray(fallbackData) ? fallbackData : []);
      } catch (fallbackError) {
        console.error('Error fetching fallback packages:', fallbackError);
      }
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      switch (activeTab) {
        case 'combined':
          // Fetch both enrollments and payments for combined view
          const [enrollmentsResponse, paymentsResponse] = await Promise.all([
            endpoints.enrollments.getAll(),
            endpoints.payments.getAll()
          ]);
          const enrollmentsData = enrollmentsResponse.data?.data || enrollmentsResponse.data || [];
          const paymentsData = paymentsResponse.data?.data || paymentsResponse.data || [];
          setEnrollments(Array.isArray(enrollmentsData) ? enrollmentsData : []);
          setPayments(Array.isArray(paymentsData) ? paymentsData : []);
          break;
        case 'payments':
          const allPaymentsResponse = await endpoints.payments.getAll();
          const allPaymentsData = allPaymentsResponse.data?.data || allPaymentsResponse.data || [];
          setPayments(Array.isArray(allPaymentsData) ? allPaymentsData : []);
          break;
        case 'cashup':
          const cashupResponse = await endpoints.dailyCashup.getAll();
          const cashupData = cashupResponse.data?.data || cashupResponse.data || [];
          setDailyCashups(Array.isArray(cashupData) ? cashupData : []);
          break;
      }
    } catch (error) {
      toast.error(`Failed to fetch ${activeTab}`);
      console.error(`Error fetching ${activeTab}:`, error);
      switch (activeTab) {
        case 'combined':
          setEnrollments([]);
          setPayments([]);
          break;
        case 'payments':
          setPayments([]);
          break;
        case 'cashup':
          setDailyCashups([]);
          break;
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Determine if the current action in the combined tab is for a payment (has 'payment_id')
      const isPaymentFlow = !!(activeTab === 'combined' && editingItem && Object.prototype.hasOwnProperty.call(editingItem, 'payment_id'));

      if (activeTab === 'combined' && !isPaymentFlow) {
        // Validate learner selection
        if (!formData.learner_id) {
          toast.error('Please select a learner');
          return;
        }
        
        // Creating or updating enrollment in combined view
        if (editingItem && editingItem.enrollment_id) {
          // Clean up the data - convert empty strings to null for nullable fields
          const enrollmentData = {
            learner_id: parseInt(formData.learner_id),
            package_id: formData.package_id ? parseInt(formData.package_id) : null,
            license_code: formData.license_code,
            total_lessons_purchased: parseInt(formData.total_lessons_purchased) || 0,
            total_amount: parseFloat(formData.total_amount) || 0,
            enrollment_date: formData.enrollment_date,
            status: formData.status
          };
          
          console.log('Updating enrollment:', editingItem.enrollment_id, enrollmentData);
          await endpoints.enrollments.update(editingItem.enrollment_id, enrollmentData);
          toast.success('Enrollment updated successfully');
        } else {
          // Clean up the data for creation
          const enrollmentData = {
            learner_id: parseInt(formData.learner_id),
            package_id: formData.package_id ? parseInt(formData.package_id) : null,
            license_code: formData.license_code,
            total_lessons_purchased: parseInt(formData.total_lessons_purchased) || 0,
            total_amount: parseFloat(formData.total_amount) || 0,
            enrollment_date: formData.enrollment_date,
            status: formData.status
          };
          
          console.log('Creating enrollment:', enrollmentData);
          await endpoints.enrollments.create(enrollmentData);
          toast.success('Enrollment created successfully');
        }
      } else if (isPaymentFlow || activeTab === 'payments') {
        if (editingItem && editingItem.payment_id) {
          await endpoints.payments.update(editingItem.payment_id, paymentFormData);
          toast.success('Payment updated successfully');
        } else {
          // Validate enrollment_id
          if (!paymentFormData.enrollment_id) {
            toast.error('Please select an enrollment');
            return;
          }
          
          // Find the enrollment to get the learner_id
          const enrollmentId = parseInt(paymentFormData.enrollment_id);
          const selectedEnrollment = enrollments.find(
            e => e.enrollment_id === enrollmentId
          );
          
          if (!selectedEnrollment) {
            console.error('Enrollment not found. Available enrollments:', enrollments);
            console.error('Looking for enrollment_id:', enrollmentId);
            toast.error('Selected enrollment not found. Please refresh and try again.');
            return;
          }
          
          // Get the current admin user
          const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');
          const receivedBy = adminUser.username || 'admin';
          
          // Include learner_id and received_by in the payment data
          const paymentData = {
            enrollment_id: enrollmentId,
            learner_id: selectedEnrollment.learner_id,
            amount: parseFloat(paymentFormData.amount),
            payment_method: paymentFormData.payment_method,
            payment_date: paymentFormData.payment_date,
            receipt_number: paymentFormData.receipt_number,
            received_by: receivedBy,
            notes: paymentFormData.notes || ''
          };
          
          console.log('Creating payment with data:', paymentData);
          console.log('Selected enrollment:', selectedEnrollment);
          
          await endpoints.payments.create(paymentData);
          toast.success('Payment recorded successfully');
        }
      } else if (activeTab === 'cashup') {
        // Handle cashup creation/update
        const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');
        const reconciledBy = adminUser.username || 'admin';
        
        const openingBalance = parseFloat(cashupFormData.opening_balance || 0);
        const cashReceived = parseFloat(cashupFormData.total_cash_received || 0);
        const eftReceived = parseFloat(cashupFormData.total_eft_received || 0);
        const cardReceived = parseFloat(cashupFormData.total_card_received || 0);
        const expenses = parseFloat(cashupFormData.total_expenses || 0);
        
        const closingBalance = openingBalance + cashReceived + eftReceived + cardReceived - expenses;
        
        const cashupData = {
          cashup_date: cashupFormData.cashup_date,
          opening_balance: openingBalance,
          total_cash_received: cashReceived,
          total_eft_received: eftReceived,
          total_card_received: cardReceived,
          total_expenses: expenses,
          closing_balance: closingBalance,
          reconciled_by: reconciledBy,
          notes: cashupFormData.notes || ''
        };
        
        console.log('Creating cashup with data:', cashupData);
        
        if (editingItem) {
          await endpoints.dailyCashup.update(editingItem.cashup_id, cashupData);
          toast.success('Cashup updated successfully');
        } else {
          await endpoints.dailyCashup.create(cashupData);
          toast.success('Cashup created successfully');
        }
      }
      setShowForm(false);
      setEditingItem(null);
      resetForm();
      fetchData();
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to save data';
      toast.error(errorMessage);
      console.error('Error saving data:', error);
      console.error('Error response:', error.response?.data);
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    if (activeTab === 'combined' || activeTab === 'enrollments') {
      setFormData({
        learner_id: item.learner_id,
        package_id: item.package_id,
        license_code: item.license_code,
        total_lessons_purchased: item.total_lessons_purchased,
        total_amount: item.total_amount,
        enrollment_date: item.enrollment_date,
        status: item.status
      });
    } else if (activeTab === 'payments') {
      setPaymentFormData({
        enrollment_id: item.enrollment_id,
        amount: item.amount,
        payment_method: item.payment_method,
        payment_date: item.payment_date,
        receipt_number: item.receipt_number,
        notes: item.notes || ''
      });
    } else if (activeTab === 'cashup') {
      setCashupFormData({
        cashup_date: item.cashup_date,
        opening_balance: item.opening_balance,
        total_cash_received: item.total_cash_received,
        total_eft_received: item.total_eft_received,
        total_card_received: item.total_card_received,
        total_expenses: item.total_expenses,
        notes: item.notes || ''
      });
    }
    setShowForm(true);
  };

  const handleDelete = async (id, type = null) => {
    const itemType = type || (activeTab === 'combined' || activeTab === 'enrollments' ? 'enrollment' : 
                              activeTab === 'payments' ? 'payment' : 'cashup');
    const confirmMessage = `Are you sure you want to delete this ${itemType}?`;
    
    if (window.confirm(confirmMessage)) {
      try {
        if (itemType === 'payment') {
          await endpoints.payments.delete(id);
        } else if (itemType === 'enrollment') {
          await endpoints.enrollments.delete(id);
        } else if (itemType === 'cashup') {
          await endpoints.dailyCashup.delete(id);
        }
        toast.success(`${itemType.charAt(0).toUpperCase() + itemType.slice(1)} deleted successfully`);
        fetchData();
      } catch (error) {
        toast.error(`Failed to delete ${itemType}`);
        console.error(`Error deleting ${itemType}:`, error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      learner_id: '',
      package_id: '',
      license_code: 'Code 08',
      total_lessons_purchased: 0,
      total_amount: 0,
      enrollment_date: new Date().toISOString().split('T')[0],
      status: 'Active'
    });
    setPaymentFormData({
      enrollment_id: '',
      amount: '',
      payment_method: 'Cash',
      payment_date: new Date().toISOString().split('T')[0],
      receipt_number: '',
      notes: ''
    });
    setCashupFormData({
      cashup_date: new Date().toISOString().split('T')[0],
      opening_balance: '',
      total_cash_received: '',
      total_eft_received: '',
      total_card_received: '',
      total_expenses: '',
      notes: ''
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Active':
        return 'text-green-600 bg-green-100';
      case 'Completed':
        return 'text-blue-600 bg-blue-100';
      case 'Forfeited':
        return 'text-red-600 bg-red-100';
      case 'Cancelled':
        return 'text-gray-600 bg-gray-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getPaymentMethodIcon = (method) => {
    switch (method) {
      case 'Cash':
        return <DollarSign className="h-4 w-4" />;
      case 'EFT':
        return <CreditCard className="h-4 w-4" />;
      case 'Bank Deposit':
        return <Receipt className="h-4 w-4" />;
      default:
        return <DollarSign className="h-4 w-4" />;
    }
  };

  const filteredData = () => {
    const data = activeTab === 'combined' ? enrollments :
                 activeTab === 'payments' ? payments : dailyCashups;
    
    if (!Array.isArray(data)) return [];
    
    return data.filter(item => {
      if (activeTab === 'combined') {
        const learner = learners.find(l => l.learner_id === item.learner_id);
        const learnerName = learner?.full_name || '';
        return learnerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
               item.learner_id?.toString().includes(searchTerm) ||
               item.license_code?.toLowerCase().includes(searchTerm.toLowerCase());
      } else if (activeTab === 'payments') {
        const learner = learners.find(l => l.learner_id === item.learner_id);
        const learnerName = learner?.full_name || '';
        return learnerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
               item.receipt_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
               item.learner_id?.toString().includes(searchTerm);
      } else {
        return item.cashup_date?.includes(searchTerm);
      }
    });
  };

  const tabs = [
    { id: 'combined', name: 'Enrollments &amp; Payments', icon: Package },
    { id: 'payments', name: 'All Payments', icon: CreditCard },
    { id: 'cashup', name: 'Daily Cashup', icon: Calendar }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-text">Financial Management</h1>
          <p className="text-textSecondary">Manage enrollments, payments, and daily cash reconciliation</p>
        </div>
        {(activeTab === 'combined' || activeTab === 'payments' || activeTab === 'cashup') && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-4 w-4" />
            {activeTab === 'combined' ? 'Add Enrollment' : 
             activeTab === 'payments' ? 'Record Payment' : 
             'Create Cashup'}
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-border">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-textSecondary hover:text-text hover:border-gray-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.name}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-textSecondary h-4 w-4" />
        <input
          type="text"
          placeholder={`Search ${activeTab}...`}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Combined Enrollments & Payments Tab */}
      {activeTab === 'combined' && (
        <div className="space-y-4">
          {filteredData().map((enrollment) => {
            const learner = learners.find(l => l.learner_id === enrollment.learner_id);
            const learnerName = learner?.full_name || `Learner #${enrollment.learner_id}`;
            
            // Get payments for this enrollment
            const enrollmentPayments = payments.filter(p => p.enrollment_id === enrollment.enrollment_id);
            const totalPaid = enrollmentPayments.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
            
            return (
              <div key={enrollment.enrollment_id} className="bg-surface border border-border rounded-lg overflow-hidden">
                {/* Enrollment Header */}
                <div className="p-6 bg-gradient-to-r from-primary/5 to-primary/10">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-text text-lg">Enrollment #{enrollment.enrollment_id}</h3>
                    <p className="text-textSecondary">{learnerName}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-text">{enrollment.enrollment_date}</p>
                    <span className={`inline-block mt-1 px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(enrollment.status)}`}>
                      {enrollment.status}
                    </span>
                  </div>
                </div>

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    <div>
                      <p className="text-sm text-textSecondary">License Code</p>
                      <p className="font-medium text-text">{enrollment.license_code}</p>
                    </div>
                    <div>
                      <p className="text-sm text-textSecondary">Lessons</p>
                      <p className="font-medium text-text">{enrollment.lessons_completed}/{enrollment.total_lessons_purchased}</p>
                    </div>
                    <div>
                      <p className="text-sm text-textSecondary">Total Amount</p>
                      <p className="font-medium text-text">R{enrollment.total_amount}</p>
                    </div>
                    <div>
                      <p className="text-sm text-textSecondary">Amount Paid</p>
                      <p className="font-medium text-green-600">R{enrollment.amount_paid || totalPaid.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-textSecondary">Balance</p>
                      <p className={`font-medium text-lg ${parseFloat(enrollment.balance) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                        R{enrollment.balance}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => handleEdit(enrollment)}
                      className="flex items-center gap-1 bg-blue-500 text-white py-2 px-3 rounded hover:bg-blue-600 transition-colors text-sm"
                    >
                      <Edit className="h-3 w-3" />
                      Edit Enrollment
                    </button>
                    <button
                      onClick={() => {
                        setPaymentFormData({
                          ...paymentFormData,
                          enrollment_id: enrollment.enrollment_id
                        });
                        setShowForm(true);
                        setEditingItem({ payment_id: null }); // Flag as payment form
                      }}
                      className="flex items-center gap-1 bg-green-500 text-white py-2 px-3 rounded hover:bg-green-600 transition-colors text-sm"
                    >
                      <Plus className="h-3 w-3" />
                      Record Payment
                    </button>
                    <button
                      onClick={() => handleDelete(enrollment.enrollment_id, 'enrollment')}
                      className="flex items-center gap-1 bg-red-500 text-white py-2 px-3 rounded hover:bg-red-600 transition-colors text-sm"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </button>
                  </div>
                </div>

                {/* Payment History */}
                {enrollmentPayments.length > 0 && (
                  <div className="p-6 border-t border-border">
                    <h4 className="font-semibold text-text mb-3 flex items-center gap-2">
                      <Receipt className="h-4 w-4" />
                      Payment History ({enrollmentPayments.length})
                    </h4>
                    <div className="space-y-2">
                      {enrollmentPayments.map((payment) => (
                        <div key={payment.payment_id} className="flex items-center justify-between p-3 bg-background rounded-lg">
                          <div className="flex items-center gap-4">
                            {getPaymentMethodIcon(payment.payment_method)}
                            <div>
                              <p className="font-medium text-text">Receipt #{payment.receipt_number}</p>
                              <p className="text-xs text-textSecondary">{payment.payment_date} • {payment.payment_method}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <p className="font-semibold text-text">R{payment.amount}</p>
                            <button
                              onClick={() => handleEdit(payment)}
                              className="text-blue-500 hover:text-blue-600"
                              title="Edit payment"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(payment.payment_id, 'payment')}
                              className="text-red-500 hover:text-red-600"
                              title="Delete payment"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {enrollmentPayments.length === 0 && (
                  <div className="p-6 border-t border-border text-center">
                    <p className="text-sm text-textSecondary">No payments recorded yet</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Enrollments Tab (old - keep for compatibility) */}
      {activeTab === 'enrollments' && (
        <div className="space-y-4">
          {filteredData().map((enrollment) => {
            const learner = learners.find(l => l.learner_id === enrollment.learner_id);
            const learnerName = learner?.full_name || `Learner #${enrollment.learner_id}`;
            
            return (
              <div key={enrollment.enrollment_id} className="bg-surface border border-border rounded-lg p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-text">Enrollment #{enrollment.enrollment_id}</h3>
                    <p className="text-sm text-textSecondary">{learnerName}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(enrollment.status)}`}>
                    {enrollment.status}
                  </span>
                </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <p className="text-sm text-textSecondary">License Code</p>
                  <p className="font-medium text-text">{enrollment.license_code}</p>
                </div>
                <div>
                  <p className="text-sm text-textSecondary">Lessons</p>
                  <p className="font-medium text-text">{enrollment.lessons_completed}/{enrollment.total_lessons_purchased}</p>
                </div>
                <div>
                  <p className="text-sm text-textSecondary">Total Amount</p>
                  <p className="font-medium text-text">R{enrollment.total_amount}</p>
                </div>
                <div>
                  <p className="text-sm text-textSecondary">Balance</p>
                  <p className={`font-medium ${enrollment.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    R{enrollment.balance}
                  </p>
                </div>
              </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(enrollment)}
                    className="flex items-center gap-1 bg-blue-500 text-white py-2 px-3 rounded hover:bg-blue-600 transition-colors text-sm"
                  >
                    <Edit className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(enrollment.enrollment_id)}
                    className="flex items-center gap-1 bg-red-500 text-white py-2 px-3 rounded hover:bg-red-600 transition-colors text-sm"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Payments Tab */}
      {activeTab === 'payments' && (
        <div className="space-y-4">
          {filteredData().map((payment) => {
            const learner = learners.find(l => l.learner_id === payment.learner_id);
            const learnerName = learner?.full_name || `Learner #${payment.learner_id}`;
            
            return (
              <div key={payment.payment_id} className="bg-surface border border-border rounded-lg p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-text">Receipt #{payment.receipt_number}</h3>
                    <p className="text-sm text-textSecondary">Payment ID: {payment.payment_id}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-text">{payment.payment_date}</p>
                    <div className="flex items-center gap-2 justify-end">
                      {getPaymentMethodIcon(payment.payment_method)}
                      <span className="text-sm text-textSecondary">{payment.payment_method}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-textSecondary">Amount</p>
                    <p className="font-medium text-text">R{payment.amount}</p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Date</p>
                    <p className="font-medium text-text">{payment.payment_date}</p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Learner</p>
                    <p className="font-medium text-text">{learnerName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-textSecondary">Received By</p>
                    <p className="font-medium text-text">{payment.received_by}</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(payment)}
                    className="flex items-center gap-1 bg-blue-500 text-white py-2 px-3 rounded hover:bg-blue-600 transition-colors text-sm"
                  >
                    <Edit className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(payment.payment_id)}
                    className="flex items-center gap-1 bg-red-500 text-white py-2 px-3 rounded hover:bg-red-600 transition-colors text-sm"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Daily Cashup Tab */}
      {activeTab === 'cashup' && (
        <div className="space-y-4">
          {filteredData().map((cashup) => (
            <div key={cashup.cashup_id} className="bg-surface border border-border rounded-lg p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-text">Cashup</h3>
                  <p className="text-sm text-textSecondary">Reconciled by: {cashup.reconciled_by}</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-text">{cashup.cashup_date}</p>
                  <span className={`inline-block mt-1 px-2 py-1 rounded-full text-xs font-medium ${
                    cashup.status === 'Reconciled' ? 'text-green-600 bg-green-100' :
                    cashup.status === 'Discrepancy' ? 'text-red-600 bg-red-100' :
                    'text-yellow-600 bg-yellow-100'
                  }`}>
                    {cashup.status}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
                <div>
                  <p className="text-sm text-textSecondary">Opening</p>
                  <p className="font-medium text-text">R{cashup.opening_balance}</p>
                </div>
                <div>
                  <p className="text-sm text-textSecondary">Cash</p>
                  <p className="font-medium text-text">R{cashup.total_cash_received}</p>
                </div>
                <div>
                  <p className="text-sm text-textSecondary">EFT</p>
                  <p className="font-medium text-text">R{cashup.total_eft_received}</p>
                </div>
                <div>
                  <p className="text-sm text-textSecondary">Card</p>
                  <p className="font-medium text-text">R{cashup.total_card_received}</p>
                </div>
                <div>
                  <p className="text-sm text-textSecondary">Closing</p>
                  <p className="font-medium text-text">R{cashup.closing_balance}</p>
                </div>
              </div>

              {cashup.variance !== 0 && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <span className="text-sm font-medium text-red-800">
                      Variance: R{cashup.variance}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(cashup)}
                  className="flex items-center gap-1 bg-blue-500 text-white py-2 px-3 rounded hover:bg-blue-600 transition-colors text-sm"
                >
                  <Edit className="h-3 w-3" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(cashup.cashup_id)}
                  className="flex items-center gap-1 bg-red-500 text-white py-2 px-3 rounded hover:bg-red-600 transition-colors text-sm"
                >
                  <Trash2 className="h-3 w-3" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Enrollment Form Modal */}
      {showForm && (activeTab === 'combined' || activeTab === 'enrollments') && !editingItem?.payment_id && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-surface p-6 rounded-lg w-full max-w-md">
            <h2 className="text-xl font-bold text-text mb-4">
              {editingItem ? 'Edit Enrollment' : 'Add New Enrollment'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Learner *
                </label>
                <select
                  required
                  value={formData.learner_id}
                  onChange={(e) => setFormData({ ...formData, learner_id: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Select a learner</option>
                  {learners.map((learner) => (
                    <option key={`learner-${learner.learner_id}`} value={learner.learner_id}>
                      {learner.full_name} ({learner.id_number})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Package (Optional)
                </label>
                <select
                  value={formData.package_id || ''}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (!value) {
                      setFormData({ ...formData, package_id: '' });
                      return;
                    }
                    const pkgId = parseInt(value);
                    const selectedPackage = packages.find(pkg => (pkg.package_id || pkg.pricing_id) === pkgId);
                    if (selectedPackage) {
                      setFormData({ 
                        ...formData, 
                        package_id: pkgId,
                        total_lessons_purchased: selectedPackage.number_of_lessons || formData.total_lessons_purchased,
                        total_amount: parseFloat(selectedPackage.price) || formData.total_amount,
                        license_code: selectedPackage.license_code || formData.license_code
                      });
                    } else {
                      setFormData({ ...formData, package_id: '' });
                    }
                  }}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">No package selected - Enter manually</option>
                  {packages.map((pkg) => (
                    <option key={`pkg-${pkg.package_id || pkg.pricing_id}`} value={pkg.package_id || pkg.pricing_id}>
                      {pkg.package_name} - {pkg.license_code} - {pkg.number_of_lessons} lessons - R{pkg.price}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-textSecondary mt-1">
                  Selecting a package will auto-fill lessons, amount, and license code
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  License Code *
                </label>
                <select
                  required
                  value={formData.license_code}
                  onChange={(e) => setFormData({ ...formData, license_code: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Code 08">Code 08</option>
                  <option value="Code 10">Code 10</option>
                  <option value="Code 14">Code 14</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text mb-1">Total Lessons</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.total_lessons_purchased}
                    onChange={(e) => setFormData({ ...formData, total_lessons_purchased: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">Total Amount</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.total_amount}
                    onChange={(e) => setFormData({ ...formData, total_amount: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">Enrollment Date</label>
                <input
                  type="date"
                  value={formData.enrollment_date}
                  onChange={(e) => setFormData({ ...formData, enrollment_date: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                  <option value="Forfeited">Forfeited</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-primary text-white py-2 px-4 rounded-lg hover:bg-primary/90 transition-colors"
                >
                  {editingItem ? 'Update' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingItem(null);
                    resetForm();
                  }}
                  className="flex-1 bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Form Modal */}
      {showForm && (activeTab === 'combined' || activeTab === 'payments') && (editingItem?.payment_id !== undefined) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-surface p-6 rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-text mb-4">
              {editingItem ? 'Edit Payment' : 'Record New Payment'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Enrollment *
                </label>
                <select
                  required
                  value={paymentFormData.enrollment_id}
                  onChange={(e) => setPaymentFormData({ ...paymentFormData, enrollment_id: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Select an enrollment</option>
                  {enrollments.map((enrollment) => (
                    <option key={`enroll-${enrollment.enrollment_id}`} value={enrollment.enrollment_id}>
                      Enrollment #{enrollment.enrollment_id} - Learner ID: {enrollment.learner_id} (Balance: R{enrollment.balance || 0})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Amount *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={paymentFormData.amount}
                  onChange={(e) => setPaymentFormData({ ...paymentFormData, amount: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Payment Method *
                </label>
                <select
                  required
                  value={paymentFormData.payment_method}
                  onChange={(e) => setPaymentFormData({ ...paymentFormData, payment_method: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Cash">Cash</option>
                  <option value="EFT">EFT</option>
                  <option value="Card">Card</option>
                  <option value="Bank Deposit">Bank Deposit</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Receipt Number *
                </label>
                <input
                  type="text"
                  required
                  value={paymentFormData.receipt_number}
                  onChange={(e) => setPaymentFormData({ ...paymentFormData, receipt_number: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="REC-001"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Payment Date
                </label>
                <input
                  type="date"
                  value={paymentFormData.payment_date}
                  onChange={(e) => setPaymentFormData({ ...paymentFormData, payment_date: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={paymentFormData.notes}
                  onChange={(e) => setPaymentFormData({ ...paymentFormData, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Additional notes..."
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-primary text-white py-2 px-4 rounded-lg hover:bg-primary/90 transition-colors"
                >
                  {editingItem ? 'Update' : 'Record Payment'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingItem(null);
                    resetForm();
                  }}
                  className="flex-1 bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cashup Form Modal */}
      {showForm && activeTab === 'cashup' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-surface p-6 rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-text mb-4">
              {editingItem ? 'Edit Daily Cashup' : 'Create Daily Cashup'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Date *
                </label>
                <input
                  type="date"
                  required
                  value={cashupFormData.cashup_date}
                  onChange={(e) => setCashupFormData({ ...cashupFormData, cashup_date: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Opening Balance
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={cashupFormData.opening_balance}
                  onChange={(e) => setCashupFormData({ ...cashupFormData, opening_balance: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="0.00"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    Cash Received
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={cashupFormData.total_cash_received}
                    onChange={(e) => setCashupFormData({ ...cashupFormData, total_cash_received: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    EFT Received
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={cashupFormData.total_eft_received}
                    onChange={(e) => setCashupFormData({ ...cashupFormData, total_eft_received: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    Card Received
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={cashupFormData.total_card_received}
                    onChange={(e) => setCashupFormData({ ...cashupFormData, total_card_received: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Total Expenses
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={cashupFormData.total_expenses}
                  onChange={(e) => setCashupFormData({ ...cashupFormData, total_expenses: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="0.00"
                />
              </div>

              {/* Closing Balance Display */}
              <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg">
                <div className="grid grid-cols-2 gap-4 mb-2">
                  <div>
                    <p className="text-xs text-textSecondary">Total Received</p>
                    <p className="text-lg font-semibold text-green-600">
                      R{(
                        parseFloat(cashupFormData.total_cash_received || 0) +
                        parseFloat(cashupFormData.total_eft_received || 0) +
                        parseFloat(cashupFormData.total_card_received || 0)
                      ).toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-textSecondary">Closing Balance</p>
                    <p className="text-2xl font-bold text-text">
                      R{(
                        parseFloat(cashupFormData.opening_balance || 0) +
                        parseFloat(cashupFormData.total_cash_received || 0) +
                        parseFloat(cashupFormData.total_eft_received || 0) +
                        parseFloat(cashupFormData.total_card_received || 0) -
                        parseFloat(cashupFormData.total_expenses || 0)
                      ).toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={cashupFormData.notes}
                  onChange={(e) => setCashupFormData({ ...cashupFormData, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Any discrepancies or notes..."
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-primary text-white py-2 px-4 rounded-lg hover:bg-primary/90 transition-colors"
                >
                  {editingItem ? 'Update' : 'Create Cashup'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingItem(null);
                    resetForm();
                  }}
                  className="flex-1 bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {filteredData().length === 0 && (
        <div className="text-center py-12">
          <DollarSign className="h-12 w-12 text-textSecondary mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text mb-2">No {activeTab} found</h3>
          <p className="text-textSecondary">
            {searchTerm ? 'Try adjusting your search terms' : `No ${activeTab} data available`}
          </p>
        </div>
      )}
    </div>
  );
}
