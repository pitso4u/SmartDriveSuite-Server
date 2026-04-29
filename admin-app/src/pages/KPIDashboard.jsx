import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  TrendingDown,
  DollarSign,
  Calendar,
  Car,
  Users,
  CheckCircle,
  AlertTriangle,
  Clock,
  Target,
  BarChart3,
  Activity
} from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';

export default function KPIDashboard() {
  const [kpis, setKpis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('today');

  useEffect(() => {
    fetchKPIs();
  }, [dateRange]);

  const fetchKPIs = async () => {
    try {
      setLoading(true);
      const response = await endpoints.dashboardViews.getKPIs({ range: dateRange });
      setKpis(response.data?.data || response.data || {});
    } catch (error) {
      toast.error('Failed to fetch KPIs');
      console.error('Error fetching KPIs:', error);
      // Set default empty KPIs to prevent errors
      setKpis({
        cashReconciliationAccuracy: 0,
        paymentCollectionRate: 0,
        odometerCompletionRate: 0,
        scheduleAccuracyRate: 0,
        vehicleUtilizationRate: 0,
        notificationDeliveryRate: 0,
        receiptIssuanceRate: 0,
        bankingCompletionRate: 0,
        alerts: []
      });
    } finally {
      setLoading(false);
    }
  };

  const KPICard = ({ title, value, target, unit = '%', icon: Icon, trend, color = 'blue' }) => {
    const percentage = target ? (value / target) * 100 : 0;
    const isGood = percentage >= 90;
    
    return (
      <div className="bg-surface rounded-lg shadow p-6 border border-border">
        <div className="flex items-start justify-between mb-4">
          <div className={`p-3 rounded-full bg-${color}-100`}>
            <Icon className={`h-6 w-6 text-${color}-600`} />
          </div>
          {trend && (
            <div className={`flex items-center gap-1 text-sm ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
              {trend > 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
              {Math.abs(trend)}%
            </div>
          )}
        </div>
        
        <h3 className="text-sm font-medium text-textSecondary mb-2">{title}</h3>
        <div className="flex items-baseline gap-2 mb-3">
          <span className="text-3xl font-bold text-text">{value}</span>
          <span className="text-sm text-textSecondary">{unit}</span>
        </div>
        
        {target && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-textSecondary">
              <span>Target: {target}{unit}</span>
              <span className={isGood ? 'text-green-600' : 'text-red-600'}>
                {percentage.toFixed(0)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className={`h-2 rounded-full ${isGood ? 'bg-green-500' : 'bg-red-500'}`}
                style={{ width: `${Math.min(percentage, 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>
    );
  };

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
          <h1 className="text-2xl font-bold text-text">KPI Dashboard</h1>
          <p className="text-textSecondary">Track key performance indicators and operational metrics</p>
        </div>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="px-4 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="today">Today</option>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
          <option value="quarter">This Quarter</option>
        </select>
      </div>

      {/* Top 8 Critical KPIs */}
      <div>
        <h2 className="text-lg font-semibold text-text mb-4 flex items-center gap-2">
          <Target className="h-5 w-5" />
          Top 8 Critical KPIs
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <KPICard
            title="Daily Cash Reconciliation"
            value={kpis?.cashReconciliationAccuracy || 0}
            target={100}
            unit="%"
            icon={DollarSign}
            trend={kpis?.cashReconciliationTrend}
            color="green"
          />
          <KPICard
            title="Payment Collection Rate"
            value={kpis?.paymentCollectionRate || 0}
            target={100}
            unit="%"
            icon={CheckCircle}
            trend={kpis?.paymentCollectionTrend}
            color="blue"
          />
          <KPICard
            title="Daily Odometer Completion"
            value={kpis?.odometerCompletionRate || 0}
            target={100}
            unit="%"
            icon={Car}
            trend={kpis?.odometerCompletionTrend}
            color="purple"
          />
          <KPICard
            title="Schedule Accuracy Rate"
            value={kpis?.scheduleAccuracyRate || 0}
            target={100}
            unit="%"
            icon={Calendar}
            trend={kpis?.scheduleAccuracyTrend}
            color="indigo"
          />
          <KPICard
            title="Vehicle Utilization"
            value={kpis?.vehicleUtilizationRate || 0}
            target={80}
            unit="%"
            icon={Activity}
            trend={kpis?.vehicleUtilizationTrend}
            color="orange"
          />
          <KPICard
            title="Student Notification Delivery"
            value={kpis?.notificationDeliveryRate || 0}
            target={100}
            unit="%"
            icon={Users}
            trend={kpis?.notificationDeliveryTrend}
            color="cyan"
          />
          <KPICard
            title="Receipt Issuance Rate"
            value={kpis?.receiptIssuanceRate || 0}
            target={100}
            unit="%"
            icon={CheckCircle}
            trend={kpis?.receiptIssuanceTrend}
            color="teal"
          />
          <KPICard
            title="Banking Completion Rate"
            value={kpis?.bankingCompletionRate || 0}
            target={100}
            unit="%"
            icon={DollarSign}
            trend={kpis?.bankingCompletionTrend}
            color="emerald"
          />
        </div>
      </div>

      {/* Financial KPIs */}
      <div>
        <h2 className="text-lg font-semibold text-text mb-4 flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          Financial Performance
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-surface rounded-lg shadow p-6 border border-border">
            <h3 className="text-sm font-medium text-textSecondary mb-2">Daily Revenue</h3>
            <p className="text-3xl font-bold text-text">R{kpis?.dailyRevenue?.toLocaleString() || 0}</p>
            <p className="text-xs text-textSecondary mt-2">Target: R{kpis?.dailyRevenueTarget?.toLocaleString() || 0}</p>
          </div>
          
          <div className="bg-surface rounded-lg shadow p-6 border border-border">
            <h3 className="text-sm font-medium text-textSecondary mb-2">Outstanding Balance</h3>
            <p className="text-3xl font-bold text-red-600">R{kpis?.outstandingBalance?.toLocaleString() || 0}</p>
            <p className="text-xs text-textSecondary mt-2">{kpis?.outstandingCount || 0} accounts</p>
          </div>
          
          <div className="bg-surface rounded-lg shadow p-6 border border-border">
            <h3 className="text-sm font-medium text-textSecondary mb-2">Average Transaction</h3>
            <p className="text-3xl font-bold text-text">R{kpis?.avgTransactionValue?.toLocaleString() || 0}</p>
            <p className="text-xs text-textSecondary mt-2">Per student</p>
          </div>
          
          <div className="bg-surface rounded-lg shadow p-6 border border-border">
            <h3 className="text-sm font-medium text-textSecondary mb-2">Package Conversion</h3>
            <p className="text-3xl font-bold text-text">{kpis?.packageConversionRate || 0}%</p>
            <p className="text-xs text-textSecondary mt-2">Single → Package</p>
          </div>
        </div>
      </div>

      {/* Operational KPIs */}
      <div>
        <h2 className="text-lg font-semibold text-text mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Operational Efficiency
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface rounded-lg shadow p-6 border border-border">
            <h3 className="text-sm font-medium text-textSecondary mb-4">Schedule Management</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-textSecondary">Advanced Booking Rate</span>
                <span className="text-sm font-medium text-text">{kpis?.advancedBookingRate || 0}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-textSecondary">Schedule Changes</span>
                <span className="text-sm font-medium text-text">{kpis?.scheduleChangeFrequency || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-textSecondary">Avg Response Time</span>
                <span className="text-sm font-medium text-text">{kpis?.avgResponseTime || 0}min</span>
              </div>
            </div>
          </div>

          <div className="bg-surface rounded-lg shadow p-6 border border-border">
            <h3 className="text-sm font-medium text-textSecondary mb-4">Vehicle Tracking</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-textSecondary">Missing Entries</span>
                <span className="text-sm font-medium text-text">{kpis?.missingOdometerEntries || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-textSecondary">Idle Time Reduction</span>
                <span className="text-sm font-medium text-text">{kpis?.idleTimeReduction || 0}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-textSecondary">Maintenance On-Time</span>
                <span className="text-sm font-medium text-text">{kpis?.maintenanceOnTime || 0}%</span>
              </div>
            </div>
          </div>

          <div className="bg-surface rounded-lg shadow p-6 border border-border">
            <h3 className="text-sm font-medium text-textSecondary mb-4">Quality &amp; Service</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-textSecondary">Data Accuracy</span>
                <span className="text-sm font-medium text-text">{kpis?.dataAccuracy || 0}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-textSecondary">Student Satisfaction</span>
                <span className="text-sm font-medium text-text">{kpis?.studentSatisfaction || 0}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-textSecondary">Complaint Resolution</span>
                <span className="text-sm font-medium text-text">{kpis?.complaintResolutionTime || 0}hrs</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Alerts & Warnings */}
      {kpis?.alerts && kpis.alerts.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-text mb-4 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-yellow-500" />
            Alerts &amp; Action Items
          </h2>
          <div className="bg-surface rounded-lg shadow border border-border">
            {kpis.alerts.map((alert, index) => (
              <div 
                key={index}
                className={`p-4 border-b border-border last:border-b-0 flex items-start gap-3 ${
                  alert.severity === 'high' ? 'bg-red-50' : 
                  alert.severity === 'medium' ? 'bg-yellow-50' : 'bg-blue-50'
                }`}
              >
                <AlertTriangle className={`h-5 w-5 mt-0.5 ${
                  alert.severity === 'high' ? 'text-red-600' : 
                  alert.severity === 'medium' ? 'text-yellow-600' : 'text-blue-600'
                }`} />
                <div className="flex-1">
                  <h4 className="font-medium text-text">{alert.title}</h4>
                  <p className="text-sm text-textSecondary mt-1">{alert.message}</p>
                </div>
                <span className="text-xs text-textSecondary">{alert.time}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
