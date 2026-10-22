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
      // Nothing could be loaded, so no metric is reportable. Leave the KPI
      // values null so the cards read "Not tracked" rather than 0%.
      setKpis({ alerts: [], notTracked: {} });
    } finally {
      setLoading(false);
    }
  };

  // A metric is reported only when the API could calculate it. A null value
  // means "Not tracked" - either there were no records for the selected period
  // or the system has no reliable source for that metric.
  const isTracked = (value) => value !== null && value !== undefined;

  const KPICard = ({ title, value, target, unit = '%', icon: Icon, trend, color = 'blue', reason }) => {
    const tracked = isTracked(value);
    const percentage = target && tracked ? (value / target) * 100 : 0;
    const validPercentage = Number.isNaN(percentage) ? 0 : Math.min(percentage, 100);
    const isGood = validPercentage >= 90;

    const colorClasses = {
      blue: 'bg-blue-100 text-blue-600',
      green: 'bg-green-100 text-green-600',
      purple: 'bg-purple-100 text-purple-600',
      indigo: 'bg-indigo-100 text-indigo-600',
      orange: 'bg-orange-100 text-orange-600',
      cyan: 'bg-cyan-100 text-cyan-600',
      teal: 'bg-teal-100 text-teal-600',
      emerald: 'bg-emerald-100 text-emerald-600'
    };

    const [bgClass, textClass] = (colorClasses[color] || colorClasses.blue).split(' ');

    return (
      <div className="bg-surface rounded-lg shadow p-6 border border-border">
        <div className="flex items-start justify-between mb-4">
          <div className={`p-3 rounded-full ${bgClass}`}>
            <Icon className={`h-6 w-6 ${textClass}`} />
          </div>
          {trend && (
            <div className={`flex items-center gap-1 text-sm ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
              {trend > 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
              {Math.abs(trend)}%
            </div>
          )}
        </div>

        <h3 className="text-sm font-medium text-textSecondary mb-2">{title}</h3>
        {tracked ? (
          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-3xl font-bold text-text">{value}</span>
            <span className="text-sm text-textSecondary">{unit}</span>
          </div>
        ) : (
          <div className="mb-3">
            <span className="text-xl font-semibold text-textSecondary">Not tracked</span>
            {reason && (
              <p className="text-xs text-textSecondary mt-1">{reason}</p>
            )}
          </div>
        )}

        {target && tracked && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-textSecondary">
              <span>Target: {target}{unit}</span>
              <span className={isGood ? 'text-green-600' : 'text-red-600'}>
                {Number.isNaN(percentage) ? 0 : percentage.toFixed(0)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full ${isGood ? 'bg-green-500' : 'bg-red-500'}`}
                style={{ width: `${validPercentage}%` }}
              />
            </div>
          </div>
        )}
      </div>
    );
  };

  // Reason a metric was not reported, if the API explained it.
  const reasonFor = (metric) => kpis?.notTracked?.[metric];

  // A metric line used in the summary sections.
  const MetricLine = ({ label, metric, unit = '%', format }) => {
    const tracked = isTracked(kpis?.[metric]);
    const reason = reasonFor(metric);

    return (
      <div className="flex justify-between">
        <span className="text-sm text-textSecondary">{label}</span>
        {tracked ? (
          <span className="text-sm font-medium text-text">
            {format ? format(kpis[metric]) : `${kpis[metric]}${unit}`}
          </span>
        ) : (
          <span className="text-sm font-medium text-textSecondary" title={reason || 'No data for the selected period'}>
            Not tracked
          </span>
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
            value={kpis?.cashReconciliationAccuracy}
            target={100}
            unit="%"
            icon={DollarSign}
            trend={kpis?.cashReconciliationTrend}
            color="green"
            reason={reasonFor('cashReconciliationAccuracy')}
          />
          <KPICard
            title="Payment Collection Rate"
            value={kpis?.paymentCollectionRate}
            target={100}
            unit="%"
            icon={CheckCircle}
            trend={kpis?.paymentCollectionTrend}
            color="blue"
            reason={reasonFor('paymentCollectionRate')}
          />
          <KPICard
            title="Daily Odometer Completion"
            value={kpis?.odometerCompletionRate}
            target={100}
            unit="%"
            icon={Car}
            trend={kpis?.odometerCompletionTrend}
            color="purple"
            reason={reasonFor('odometerCompletionRate')}
          />
          <KPICard
            title="Schedule Accuracy Rate"
            value={kpis?.scheduleAccuracyRate}
            target={100}
            unit="%"
            icon={Calendar}
            trend={kpis?.scheduleAccuracyTrend}
            color="indigo"
            reason={reasonFor('scheduleAccuracyRate')}
          />
          <KPICard
            title="Vehicle Utilization"
            value={kpis?.vehicleUtilizationRate}
            unit="%"
            icon={Activity}
            trend={kpis?.vehicleUtilizationTrend}
            color="orange"
            reason={reasonFor('vehicleUtilizationRate')}
          />
          <KPICard
            title="Student Notification Delivery"
            value={kpis?.notificationDeliveryRate}
            target={100}
            unit="%"
            icon={Users}
            trend={kpis?.notificationDeliveryTrend}
            color="cyan"
            reason={reasonFor('notificationDeliveryRate')}
          />
          <KPICard
            title="Receipt Issuance Rate"
            value={kpis?.receiptIssuanceRate}
            target={100}
            unit="%"
            icon={CheckCircle}
            trend={kpis?.receiptIssuanceTrend}
            color="teal"
            reason={reasonFor('receiptIssuanceRate')}
          />
          <KPICard
            title="Banking Completion Rate"
            value={kpis?.bankingCompletionRate}
            target={100}
            unit="%"
            icon={DollarSign}
            trend={kpis?.bankingCompletionTrend}
            color="emerald"
            reason={reasonFor('bankingCompletionRate')}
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
            {isTracked(kpis?.dailyRevenue) ? (
              <>
                <p className="text-3xl font-bold text-text">R{kpis.dailyRevenue.toLocaleString()}</p>
                <p className="text-xs text-textSecondary mt-2">
                  {isTracked(kpis?.dailyRevenueTarget)
                    ? `Target: R${kpis.dailyRevenueTarget.toLocaleString()}`
                    : 'No revenue target configured'}
                </p>
              </>
            ) : (
              <>
                <p className="text-xl font-semibold text-textSecondary">Not tracked</p>
                <p className="text-xs text-textSecondary mt-2">
                  {reasonFor('dailyRevenue') || 'No revenue recorded for the selected period'}
                </p>
              </>
            )}
          </div>

          <div className="bg-surface rounded-lg shadow p-6 border border-border">
            <h3 className="text-sm font-medium text-textSecondary mb-2">Outstanding Balance</h3>
            {isTracked(kpis?.outstandingBalance) ? (
              <>
                <p className="text-3xl font-bold text-red-600">R{kpis.outstandingBalance.toLocaleString()}</p>
                <p className="text-xs text-textSecondary mt-2">{kpis.outstandingCount || 0} accounts</p>
              </>
            ) : (
              <>
                <p className="text-xl font-semibold text-textSecondary">Not tracked</p>
                <p className="text-xs text-textSecondary mt-2">
                  {reasonFor('outstandingBalance') || 'No enrollment records for the selected period'}
                </p>
              </>
            )}
          </div>

          <div className="bg-surface rounded-lg shadow p-6 border border-border">
            <h3 className="text-sm font-medium text-textSecondary mb-2">Average Transaction</h3>
            {isTracked(kpis?.avgTransactionValue) ? (
              <>
                <p className="text-3xl font-bold text-text">R{kpis.avgTransactionValue.toLocaleString()}</p>
                <p className="text-xs text-textSecondary mt-2">Per student</p>
              </>
            ) : (
              <>
                <p className="text-xl font-semibold text-textSecondary">Not tracked</p>
                <p className="text-xs text-textSecondary mt-2">
                  {reasonFor('avgTransactionValue') || 'No payments for the selected period'}
                </p>
              </>
            )}
          </div>

          <div className="bg-surface rounded-lg shadow p-6 border border-border">
            <h3 className="text-sm font-medium text-textSecondary mb-2">Package Conversion</h3>
            {isTracked(kpis?.packageConversionRate) ? (
              <>
                <p className="text-3xl font-bold text-text">{kpis.packageConversionRate}%</p>
                <p className="text-xs text-textSecondary mt-2">Single → Package</p>
              </>
            ) : (
              <>
                <p className="text-xl font-semibold text-textSecondary">Not tracked</p>
                <p className="text-xs text-textSecondary mt-2">
                  {reasonFor('packageConversionRate') || 'No enrollments for the selected period'}
                </p>
              </>
            )}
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
              <MetricLine label="Advanced Booking Rate" metric="advancedBookingRate" />
              <MetricLine label="Schedule Changes" metric="scheduleChangeFrequency" unit="" />
              <MetricLine label="Avg Response Time" metric="avgResponseTime" unit="min" />
            </div>
          </div>

          <div className="bg-surface rounded-lg shadow p-6 border border-border">
            <h3 className="text-sm font-medium text-textSecondary mb-4">Vehicle Tracking</h3>
            <div className="space-y-3">
              <MetricLine label="Missing Entries" metric="missingOdometerEntries" unit="" />
              <MetricLine label="Idle Time Reduction" metric="idleTimeReduction" />
              <MetricLine label="Maintenance On-Time" metric="maintenanceOnTime" />
            </div>
          </div>

          <div className="bg-surface rounded-lg shadow p-6 border border-border">
            <h3 className="text-sm font-medium text-textSecondary mb-4">Quality &amp; Service</h3>
            <div className="space-y-3">
              <MetricLine label="Data Accuracy" metric="dataAccuracy" />
              <MetricLine label="Student Satisfaction" metric="studentSatisfaction" />
              <MetricLine label="Complaint Resolution" metric="complaintResolutionTime" unit="hrs" />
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
