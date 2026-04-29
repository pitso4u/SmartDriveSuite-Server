import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  Receipt, 
  CreditCard,
  Calendar,
  Download,
  FileText
} from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';

const StatCard = ({ title, value, icon: Icon, color, subtitle, trend }) => (
  <div className="bg-surface rounded-lg shadow p-6 border-l-4 hover:shadow-lg transition-all duration-300 neon-glow-soft hover:neon-glow hover:scale-105 neon-border" style={{ borderLeftColor: color }}>
    <div className="flex items-center justify-between">
      <div className="flex items-center">
        <div className={`p-3 rounded-full neon-glow-soft`} style={{ backgroundColor: color }}>
          <Icon className="h-6 w-6 text-white" />
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-textSecondary">{title}</p>
          <p className="text-2xl font-semibold text-text">{value}</p>
          {subtitle && (
            <p className="text-xs text-textSecondary mt-1">{subtitle}</p>
          )}
          {trend !== undefined && (
            <div className="flex items-center mt-1">
              {trend > 0 ? (
                <TrendingUp className="h-3 w-3 text-success mr-1" />
              ) : trend < 0 ? (
                <TrendingDown className="h-3 w-3 text-error mr-1" />
              ) : null}
              <span className={`text-xs ${trend > 0 ? 'text-success' : trend < 0 ? 'text-error' : 'text-textSecondary'}`}>
                {trend > 0 ? '+' : ''}{trend}% vs last month
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  </div>
);

export default function Finance() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('monthly');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchFinanceStats();
  }, [selectedPeriod, selectedMonth, selectedYear]);

  const fetchFinanceStats = async () => {
    try {
      setLoading(true);
      
      let response;
      if (selectedPeriod === 'daily') {
        const today = new Date().toISOString().split('T')[0];
        response = await endpoints.reports.getDailySummary(today);
      } else if (selectedPeriod === 'monthly') {
        response = await endpoints.reports.getMonthlySummary(selectedYear, selectedMonth);
      } else {
        response = await endpoints.reports.getYearlySummary(selectedYear);
      }
      
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch finance stats:', error);
      // Set default stats for UI purposes
      setStats({
        totalIncome: 0,
        totalExpenses: 0,
        netProfit: 0,
        transactionCount: 0
      });
    } finally {
      setLoading(false);
    }
  };

  const exportReport = async (format = 'csv') => {
    try {
      const response = await endpoints.reports.exportCSV(selectedPeriod, {
        year: selectedYear,
        month: selectedMonth
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `finance-report-${selectedPeriod}-${selectedYear}-${selectedMonth}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Report exported successfully');
    } catch (error) {
      toast.error('Failed to export report');
    }
  };

  // Sample data for charts (will be replaced with real data from API)
  const monthlyData = [
    { month: 'Jan', income: 45000, expenses: 28000 },
    { month: 'Feb', income: 52000, expenses: 30000 },
    { month: 'Mar', income: 48000, expenses: 27000 },
    { month: 'Apr', income: 61000, expenses: 32000 },
    { month: 'May', income: 55000, expenses: 29000 },
    { month: 'Jun', income: 67000, expenses: 35000 },
  ];

  const paymentMethodData = [
    { name: 'Cash', value: stats?.paymentMethods?.cash || 0, color: '#10B981' },
    { name: 'Card', value: stats?.paymentMethods?.card || 0, color: '#3B82F6' },
    { name: 'EFT', value: stats?.paymentMethods?.eft || 0, color: '#8B5CF6' },
  ];

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Finance Dashboard</h1>
          <p className="text-gray-600">Track income, expenses, and financial performance</p>
        </div>
        <div className="flex gap-2">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="input"
          >
            <option value="daily">Today</option>
            <option value="monthly">This Month</option>
            <option value="yearly">This Year</option>
          </select>
          
          {selectedPeriod === 'monthly' && (
            <>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                className="input"
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {new Date(2000, i).toLocaleString('default', { month: 'long' })}
                  </option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="input"
              >
                {Array.from({ length: 5 }, (_, i) => {
                  const year = new Date().getFullYear() - i;
                  return <option key={year} value={year}>{year}</option>;
                })}
              </select>
            </>
          )}
          
          <button 
            onClick={() => exportReport('csv')}
            className="btn btn-secondary flex items-center"
          >
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          title="Total Income"
          value={`R${(stats?.totalIncome || 0).toFixed(2)}`}
          icon={DollarSign}
          color="#10B981"
          subtitle="Payments received"
          trend={stats?.incomeTrend}
        />
        <StatCard
          title="Total Expenses"
          value={`R${(stats?.totalExpenses || 0).toFixed(2)}`}
          icon={Receipt}
          color="#EF4444"
          subtitle="Business expenses"
          trend={stats?.expensesTrend}
        />
        <StatCard
          title="Net Profit"
          value={`R${((stats?.totalIncome || 0) - (stats?.totalExpenses || 0)).toFixed(2)}`}
          icon={TrendingUp}
          color="#3B82F6"
          subtitle="Income - Expenses"
        />
        <StatCard
          title="Transactions"
          value={stats?.transactionCount || 0}
          icon={CreditCard}
          color="#8B5CF6"
          subtitle="Total transactions"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Income vs Expenses Trend */}
        <div className="bg-surface rounded-lg shadow p-6 neon-glow-soft hover:neon-glow transition-all duration-300 neon-border">
          <h3 className="text-lg font-medium text-text mb-4">Income vs Expenses</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="income" stroke="#10B981" strokeWidth={2} name="Income" />
              <Line type="monotone" dataKey="expenses" stroke="#EF4444" strokeWidth={2} name="Expenses" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Payment Methods Distribution */}
        <div className="bg-surface rounded-lg shadow p-6 neon-glow-soft hover:neon-glow transition-all duration-300 neon-border">
          <h3 className="text-lg font-medium text-text mb-4">Payment Methods</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={paymentMethodData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: R${value.toFixed(0)}`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {paymentMethodData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-surface rounded-lg shadow p-6 neon-glow-soft hover:neon-glow transition-all duration-300 neon-border">
        <h3 className="text-lg font-medium text-text mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <a
            href="/#/transactions"
            className="flex items-center justify-center p-4 border border-border rounded-lg hover:bg-background transition-colors"
          >
            <Receipt className="h-6 w-6 text-blue-500 mr-2" />
            <span className="text-sm font-medium">View Transactions</span>
          </a>
          <a
            href="/#/expenses"
            className="flex items-center justify-center p-4 border border-border rounded-lg hover:bg-background transition-colors"
          >
            <DollarSign className="h-6 w-6 text-red-500 mr-2" />
            <span className="text-sm font-medium">View Expenses</span>
          </a>
          <button 
            onClick={() => exportReport('csv')}
            className="flex items-center justify-center p-4 border border-border rounded-lg hover:bg-background transition-colors"
          >
            <Download className="h-6 w-6 text-green-500 mr-2" />
            <span className="text-sm font-medium">Export Report</span>
          </button>
          <a
            href="/#/payslips"
            className="flex items-center justify-center p-4 border border-border rounded-lg hover:bg-background transition-colors"
          >
            <FileText className="h-6 w-6 text-purple-500 mr-2" />
            <span className="text-sm font-medium">Generate Payslips</span>
          </a>
        </div>
      </div>
    </div>
  );
}


