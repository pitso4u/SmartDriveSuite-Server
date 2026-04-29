import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, DollarSign, CheckCircle, Clock, Upload } from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    category: '',
    vendor: '',
    amount: '',
    reference: '',
    description: '',
    periodicity: 'one_time'
  });

  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const response = await endpoints.expenses.getAll();
      setExpenses(response.data.data || response.data || []);
    } catch (error) {
      toast.error('Failed to fetch expenses');
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setEditingExpense(null);
    setFormData({
      date: new Date().toISOString().split('T')[0],
      category: '',
      vendor: '',
      amount: '',
      reference: '',
      description: '',
      periodicity: 'one_time'
    });
    setIsModalOpen(true);
  };

  const handleEdit = (expense) => {
    setEditingExpense(expense);
    setFormData({
      date: expense.date?.split('T')[0] || new Date().toISOString().split('T')[0],
      category: expense.category || '',
      vendor: expense.vendor || '',
      amount: expense.amount || '',
      reference: expense.reference || '',
      description: expense.description || '',
      periodicity: expense.periodicity || 'one_time'
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    try {
      if (editingExpense) {
        await endpoints.expenses.update(editingExpense.id, formData);
        toast.success('Expense updated successfully');
      } else {
        await endpoints.expenses.create(formData);
        toast.success('Expense created successfully');
      }
      
      setIsModalOpen(false);
      fetchExpenses();
    } catch (error) {
      toast.error(editingExpense ? 'Failed to update expense' : 'Failed to create expense');
    }
  };

  const handleApprove = async (id) => {
    try {
      await endpoints.expenses.approve(id);
      toast.success('Expense approved');
      fetchExpenses();
    } catch (error) {
      toast.error('Failed to approve expense');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this expense?')) {
      try {
        await endpoints.expenses.delete(id);
        toast.success('Expense deleted successfully');
        fetchExpenses();
      } catch (error) {
        toast.error('Failed to delete expense');
      }
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const filteredExpenses = expenses.filter(e =>
    e.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.vendor?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalExpenses = expenses
    .reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);

  const approvedExpenses = expenses
    .filter(e => e.approved_at)
    .reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);

  const pendingExpenses = expenses
    .filter(e => !e.approved_at)
    .reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);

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
          <h1 className="text-2xl font-bold text-gray-900">Expenses</h1>
          <p className="text-gray-600">Track and manage business expenses</p>
        </div>
        <button 
          onClick={handleAddNew}
          className="btn btn-primary flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Expense
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface rounded-lg shadow p-4 neon-glow-soft hover:neon-glow hover:scale-105 transition-all duration-300 neon-border">
          <div className="flex items-center">
            <div className="p-2 bg-error rounded-lg neon-glow-soft">
              <DollarSign className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Total Expenses</p>
              <p className="text-2xl font-bold text-text">R{totalExpenses.toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="bg-surface rounded-lg shadow p-4 neon-glow-soft hover:neon-glow hover:scale-105 transition-all duration-300 neon-border">
          <div className="flex items-center">
            <div className="p-2 bg-success rounded-lg neon-glow-soft">
              <CheckCircle className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Approved</p>
              <p className="text-2xl font-bold text-text">R{approvedExpenses.toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="bg-surface rounded-lg shadow p-4 neon-glow-soft hover:neon-glow hover:scale-105 transition-all duration-300 neon-border">
          <div className="flex items-center">
            <div className="p-2 bg-warning rounded-lg neon-glow-soft">
              <Clock className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Pending Approval</p>
              <p className="text-2xl font-bold text-text">R{pendingExpenses.toFixed(2)}</p>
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
                placeholder="Search expenses by category, vendor, or description..."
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
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Vendor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Amount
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
              {filteredExpenses.map((expense) => (
                <tr key={expense.id} className="hover:bg-background hover:neon-glow-soft transition-all duration-200">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-text">
                    {new Date(expense.date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-text">
                    {expense.category}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-text">
                    {expense.vendor || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-text">
                    R{parseFloat(expense.amount).toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-text">
                    {expense.reference || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {expense.approved_at ? (
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                        Approved
                      </span>
                    ) : (
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                        Pending
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end space-x-2">
                      {!expense.approved_at && (
                        <button 
                          onClick={() => handleApprove(expense.id)}
                          className="text-green-600 hover:text-green-900"
                          title="Approve expense"
                        >
                          <CheckCircle className="h-4 w-4" />
                        </button>
                      )}
                      <button 
                        onClick={() => handleEdit(expense)}
                        className="text-primary-600 hover:text-primary-900"
                        title="Edit expense"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(expense.id)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete expense"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredExpenses.length === 0 && (
          <div className="text-center py-8">
            <DollarSign className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No expenses found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding a new expense.'}
            </p>
          </div>
        )}
      </div>

      {/* Create/Edit Expense Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingExpense ? 'Edit Expense' : 'Add New Expense'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date *
              </label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleInputChange}
                required
                className="input"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category *
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                required
                className="input"
              >
                <option value="">Select category</option>
                <option value="Fuel">Fuel</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Insurance">Insurance</option>
                <option value="Rent">Rent</option>
                <option value="Utilities">Utilities</option>
                <option value="Salaries">Salaries</option>
                <option value="Marketing">Marketing</option>
                <option value="Office Supplies">Office Supplies</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Vendor
              </label>
              <input
                type="text"
                name="vendor"
                value={formData.vendor}
                onChange={handleInputChange}
                className="input"
                placeholder="Enter vendor name"
              />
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
                Reference Number
              </label>
              <input
                type="text"
                name="reference"
                value={formData.reference}
                onChange={handleInputChange}
                className="input"
                placeholder="Invoice/Receipt number"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Periodicity
              </label>
              <select
                name="periodicity"
                value={formData.periodicity}
                onChange={handleInputChange}
                className="input"
              >
                <option value="one_time">One Time</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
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
              placeholder="Additional details about this expense"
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
              {editingExpense ? 'Update Expense' : 'Create Expense'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

