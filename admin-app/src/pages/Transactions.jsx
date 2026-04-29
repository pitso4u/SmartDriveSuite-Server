import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, DollarSign, Download, Receipt, CreditCard } from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [learners, setLearners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    learner_id: '',
    type: 'payment',
    amount: '',
    method: 'cash',
    reference: '',
    description: ''
  });

  useEffect(() => {
    fetchTransactions();
    fetchLearners();
  }, []);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const response = await endpoints.transactions.getAll();
      setTransactions(response.data.data || response.data || []);
    } catch (error) {
      toast.error('Failed to fetch transactions');
    } finally {
      setLoading(false);
    }
  };

  const fetchLearners = async () => {
    try {
      const response = await endpoints.learners.getAll();
      setLearners(response.data.data || response.data || []);
    } catch (error) {
      console.error('Failed to fetch learners');
    }
  };

  const handleAddNew = () => {
    setFormData({
      learner_id: '',
      type: 'payment',
      amount: '',
      method: 'cash',
      reference: '',
      description: ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.learner_id) {
      toast.error('Please select a learner');
      return;
    }
    
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    try {
      await endpoints.transactions.create(formData);
      toast.success('Transaction created successfully');
      setIsModalOpen(false);
      fetchTransactions();
    } catch (error) {
      toast.error('Failed to create transaction');
    }
  };

  const handleGenerateReceipt = async (transactionId) => {
    try {
      const response = await endpoints.receipts.generate(transactionId);
      toast.success('Receipt generated successfully!');
      
      // Download the receipt
      if (response.data.receipt?.id) {
        await downloadReceipt(response.data.receipt.id);
      }
    } catch (error) {
      toast.error('Failed to generate receipt');
    }
  };

  const downloadReceipt = async (receiptId) => {
    try {
      const response = await endpoints.receipts.download(receiptId);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `receipt-${receiptId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      toast.error('Failed to download receipt');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const filteredTransactions = transactions.filter(t =>
    t.learner_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.reference?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.method?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getTypeColor = (type) => {
    return type === 'payment' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const totalIncome = transactions
    .filter(t => t.type === 'payment' && t.status === 'completed')
    .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

  const totalRefunds = transactions
    .filter(t => t.type === 'refund' && t.status === 'completed')
    .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
          <p className="text-gray-600">Manage payments, refunds and financial transactions</p>
        </div>
        <button 
          onClick={handleAddNew}
          className="btn btn-primary flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Transaction
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-surface rounded-lg shadow p-4 neon-glow-soft hover:neon-glow hover:scale-105 transition-all duration-300 neon-border">
          <div className="flex items-center">
            <div className="p-2 bg-success rounded-lg neon-glow-soft">
              <DollarSign className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Total Income</p>
              <p className="text-2xl font-bold text-text">R{totalIncome.toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="bg-surface rounded-lg shadow p-4 neon-glow-soft hover:neon-glow hover:scale-105 transition-all duration-300 neon-border">
          <div className="flex items-center">
            <div className="p-2 bg-error rounded-lg neon-glow-soft">
              <DollarSign className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Total Refunds</p>
              <p className="text-2xl font-bold text-text">R{totalRefunds.toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="bg-surface rounded-lg shadow p-4 neon-glow-soft hover:neon-glow hover:scale-105 transition-all duration-300 neon-border">
          <div className="flex items-center">
            <div className="p-2 bg-info rounded-lg neon-glow-soft">
              <Receipt className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Net Revenue</p>
              <p className="text-2xl font-bold text-text">R{(totalIncome - totalRefunds).toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="bg-surface rounded-lg shadow p-4 neon-glow-soft hover:neon-glow hover:scale-105 transition-all duration-300 neon-border">
          <div className="flex items-center">
            <div className="p-2 bg-secondary rounded-lg neon-glow-soft">
              <CreditCard className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Total Transactions</p>
              <p className="text-2xl font-bold text-text">{transactions.length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-surface rounded-lg shadow p-6 neon-glow-soft hover:neon-glow transition-all duration-300 neon-border">
        <div className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-textSecondary h-4 w-4" />
              <input
                type="text"
                placeholder="Search transactions by learner, reference, or method..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-surface rounded-lg shadow overflow-hidden neon-glow-soft hover:neon-glow transition-all duration-300 neon-border">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border">
            <thead className="bg-background">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Date & Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Learner
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Method
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Reference
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-surface divide-y divide-border">
              {filteredTransactions.map((transaction) => (
                <tr key={transaction.id} className="hover:bg-background hover:neon-glow-soft transition-all duration-200">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-text">
                    {new Date(transaction.created_at).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-text">
                    {transaction.learner_name || 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getTypeColor(transaction.type)}`}>
                      {transaction.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-text">
                    R{parseFloat(transaction.amount).toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-text">
                    {transaction.method}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-text">
                    {transaction.reference || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(transaction.status)}`}>
                      {transaction.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end space-x-2">
                      <button 
                        onClick={() => handleGenerateReceipt(transaction.id)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Generate Receipt"
                      >
                        <Receipt className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredTransactions.length === 0 && (
          <div className="text-center py-8">
            <DollarSign className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No transactions found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm ? 'Try adjusting your search terms.' : 'Get started by creating a new transaction.'}
            </p>
          </div>
        )}
      </div>

      {/* Create Transaction Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="New Transaction"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Learner *
              </label>
              <select
                name="learner_id"
                value={formData.learner_id}
                onChange={handleInputChange}
                required
                className="input"
              >
                <option value="">Select a learner</option>
                {learners.map(learner => (
                  <option key={learner.learner_id} value={learner.learner_id}>
                    {learner.full_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Transaction Type *
              </label>
              <select
                name="type"
                value={formData.type}
                onChange={handleInputChange}
                required
                className="input"
              >
                <option value="payment">Payment</option>
                <option value="refund">Refund</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Amount (R) *
              </label>
              <input
                type="number"
                name="amount"
                value={formData.amount}
                onChange={handleInputChange}
                required
                min="0.01"
                step="0.01"
                className="input"
                placeholder="0.00"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Payment Method *
              </label>
              <select
                name="method"
                value={formData.method}
                onChange={handleInputChange}
                required
                className="input"
              >
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="eft">EFT</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Reference Number
              </label>
              <input
                type="text"
                name="reference"
                value={formData.reference}
                onChange={handleInputChange}
                className="input"
                placeholder="e.g., CASH-20251012-001"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows={3}
              className="input"
              placeholder="Additional notes about this transaction"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary flex items-center"
            >
              <DollarSign className="h-4 w-4 mr-2" />
              Create Transaction
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}


