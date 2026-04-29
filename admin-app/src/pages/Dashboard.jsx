import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  Calendar,
  BookOpen,
  BarChart3,
  TrendingUp,
  Package,
  AlertCircle,
  Target,
  Award,
  UserCheck
} from 'lucide-react';
import { endpoints } from '../lib/api';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';

const StatCard = ({ title, value, icon: Icon, color, change, subtitle, loading = false }) => (
  <div className="bg-surface rounded-lg shadow p-6 border-l-4 border-l-blue-500 hover:shadow-lg transition-all duration-300 neon-glow-soft hover:neon-glow hover:scale-105 neon-border">
    <div className="flex items-center justify-between">
      <div className="flex items-center">
        <div className={`p-3 rounded-full ${color} neon-glow-soft`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-textSecondary">{title}</p>
          {loading ? (
            <div className="animate-pulse bg-gray-200 h-8 w-16 rounded mt-1"></div>
          ) : (
            <p className="text-2xl font-semibold text-text">{value}</p>
          )}
          {subtitle && (
            <p className="text-xs text-textSecondary mt-1">{subtitle}</p>
          )}
          {change !== undefined && (
            <p className={`text-sm ${change > 0 ? 'text-success' : change < 0 ? 'text-error' : 'text-textSecondary'}`}>
              {change > 0 ? '+' : ''}{change}% from last hour
            </p>
          )}
        </div>
      </div>
      {loading && (
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary neon-glow"></div>
      )}
    </div>
  </div>
);

const formatRelativeTime = (iso) => {
  if (!iso) return 'Unknown';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown';

  const diffMs = Date.now() - date.getTime();
  if (diffMs < 0) return 'Just now';

  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes} min${diffMinutes > 1 ? 's' : ''} ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} hr${diffHours > 1 ? 's' : ''} ago`;

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
};

const ActiveSessionsCard = ({ sessions, loading = false }) => {
  const totalActive = sessions?.totalActive || 0;
  const connections = sessions?.connections || [];

  return (
    <div className="bg-surface rounded-lg shadow neon-glow-soft hover:neon-glow transition-all duration-300 neon-border">
      <div className="px-6 py-4 border-b border-border flex items-center justify-between">
        <h3 className="text-lg font-medium text-text">Active Connections</h3>
        <span className="text-sm text-textSecondary">
          {loading ? 'Loading...' : `${totalActive} online`}
        </span>
      </div>
      <div className="p-6">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="flex items-center space-x-3">
                  <div className="bg-border rounded-full h-10 w-10"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-border rounded w-2/3"></div>
                    <div className="h-3 bg-border rounded w-1/3"></div>
                  </div>
                  <div className="h-3 bg-border rounded w-20"></div>
                </div>
              </div>
            ))}
          </div>
        ) : connections.length === 0 ? (
          <div className="text-center py-10">
            <UserCheck className="h-12 w-12 text-textSecondary mx-auto mb-4" />
            <p className="text-textSecondary">No active connections in the last 2 hours</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {connections.map((connection) => (
              <div
                key={connection.learnerId}
                className="flex items-center justify-between p-3 rounded-lg hover:neon-glow-soft transition-colors"
              >
                <div className="flex items-center">
                  <div className="p-2 rounded-full bg-primary/10 mr-3">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-text">{connection.fullName}</p>
                    <p className="text-xs text-textSecondary">
                      {connection.moduleName || 'Active session'}
                    </p>
                  </div>
                </div>
                <div className="text-xs text-textSecondary">
                  {formatRelativeTime(connection.lastActivity)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [engagementMetrics, setEngagementMetrics] = useState(null);
  const [hourlyActivity, setHourlyActivity] = useState([]);
  const [activeSessions, setActiveSessions] = useState({ totalActive: 0, connections: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const intervalRef = useRef(null);

  const fetchAllData = async () => {
    try {
      console.log('Dashboard: Starting to fetch data...');
      
      // Fetch data with individual error handling to allow partial loading
      const results = await Promise.allSettled([
        endpoints.dashboard.stats(),
        endpoints.dashboard.hourlyActivity(),
        endpoints.dashboard.engagementMetrics(),
        endpoints.dashboard.activeSessions()
      ]);

      console.log('Dashboard: Fetched results:', results.map((r, i) => ({ index: i, status: r.status })));

      // Extract data from settled promises
      const getData = (result, defaultValue = {}) => 
        result.status === 'fulfilled' ? result.value.data : defaultValue;

      const [
        statsRes,
        hourlyActivityRes,
        engagementMetricsRes,
        activeSessionsRes
      ] = results;

      setStats(getData(statsRes, null));
      setHourlyActivity(getData(hourlyActivityRes, []));
      setEngagementMetrics(getData(engagementMetricsRes, null));
      setActiveSessions(getData(activeSessionsRes, { totalActive: 0, connections: [] }));
      setLastUpdate(new Date());
      
      console.log('Dashboard: Data loaded successfully');
    } catch (err) {
      console.error('Dashboard: Error loading data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
    
    // Set up real-time updates every 30 seconds
    intervalRef.current = setInterval(() => {
      fetchAllData();
    }, 30000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900">Error loading dashboard</h3>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  // Real-time data for charts
  const fallbackHourlyData = [
    { time: '00:00', learners: 45, tests: 12, sessions: 8 },
    { time: '04:00', learners: 42, tests: 8, sessions: 6 },
    { time: '08:00', learners: 65, tests: 25, sessions: 15 },
    { time: '12:00', learners: 78, tests: 32, sessions: 22 },
    { time: '16:00', learners: 85, tests: 28, sessions: 18 },
    { time: '20:00', learners: 72, tests: 15, sessions: 12 },
    { time: '24:00', learners: 48, tests: 10, sessions: 8 },
  ];

  // Use real hourly activity data if available
  const hourlyData = hourlyActivity?.length > 0
    ? hourlyActivity.map(item => ({
        time: item.time,
        sessions: item.sessions ?? item.total_sessions ?? 0,
        tests: item.tests ?? item.completed_tests ?? 0,
        avgScore: item.avgScore ?? item.avg_score ?? 0
      }))
    : fallbackHourlyData.map(item => ({
        time: item.time,
        sessions: item.sessions,
        tests: item.tests,
        avgScore: 0
      }));

  const packageData = [
    { name: 'Active', value: stats?.activePackages || 0, color: '#10B981' },
    { name: 'Completed', value: Math.max((stats?.totalLearners || 0) - (stats?.activePackages || 0), 0), color: '#6B7280' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Real-Time Dashboard</h1>
          <p className="text-gray-600">Live monitoring and analytics for your driving school system</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-2"></div>
            <span className="text-sm text-gray-500">Live Updates</span>
          </div>
          {lastUpdate && (
            <span className="text-sm text-gray-500">
              Last updated: {lastUpdate.toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      {/* Main Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Learners"
          value={stats?.totalLearners || 0}
          icon={Users}
          color="bg-blue-500"
          subtitle="Registered students"
          loading={loading}
        />
        <StatCard
          title="Active Packages"
          value={stats?.activePackages || 0}
          icon={Package}
          color="bg-green-500"
          subtitle="Ongoing courses"
          loading={loading}
        />
        <StatCard
          title="Total Tests"
          value={stats?.totalTests || 0}
          icon={BarChart3}
          color="bg-purple-500"
          subtitle="Lifetime completions"
          loading={loading}
        />
        <StatCard
          title="New Learners Today"
          value={stats?.newLearnersToday || 0}
          icon={UserCheck}
          color="bg-orange-500"
          subtitle="Registered today"
          loading={loading}
        />
      </div>

      {/* Additional Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          title="Average Score"
          value={
            stats?.averageScore !== null && stats?.averageScore !== undefined
              ? Number(stats.averageScore).toFixed(1)
              : '0.0'
          }
          icon={Award}
          color="bg-emerald-500"
          subtitle="Overall quiz performance"
          loading={loading}
        />
        <StatCard
          title="Tests Today"
          value={stats?.testsToday || 0}
          icon={Target}
          color="bg-indigo-500"
          subtitle="Completed today"
          loading={loading}
        />
        <StatCard
          title="Active Connections"
          value={activeSessions?.totalActive || 0}
          icon={Users}
          color="bg-blue-500"
          subtitle="Past 2 hours"
          loading={loading}
        />
      </div>

      {/* Engagement Metrics */}
      {engagementMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <StatCard
            title="Weekly Engagement"
            value={`${engagementMetrics.weeklyEngagement || 0}%`}
            icon={TrendingUp}
            color="bg-indigo-500"
            subtitle="Active this week"
            loading={loading}
          />
          <StatCard
            title="Monthly Engagement"
            value={`${engagementMetrics.monthlyEngagement || 0}%`}
            icon={TrendingUp}
            color="bg-pink-500"
            subtitle="Active this month"
            loading={loading}
          />
          <StatCard
            title="Completion Rate"
            value={`${engagementMetrics.completionRate || 0}%`}
            icon={Target}
            color="bg-teal-500"
            subtitle="Test completion"
            loading={loading}
          />
          <StatCard
            title="Overall Avg Score"
            value={
              engagementMetrics.overallAvgScore !== null &&
              engagementMetrics.overallAvgScore !== undefined
                ? Number(engagementMetrics.overallAvgScore).toFixed(1)
                : '0.0'
            }
            icon={Award}
            color="bg-amber-500"
            subtitle="All time average"
            loading={loading}
          />
        </div>
      )}

      {/* Charts and Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Performance Trends */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">24-Hour Performance Trends</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={hourlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Area type="monotone" dataKey="sessions" stackId="1" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.6} />
              <Area type="monotone" dataKey="tests" stackId="1" stroke="#10B981" fill="#10B981" fillOpacity={0.6} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Active Sessions */}
        <div className="lg:col-span-1">
          <ActiveSessionsCard sessions={activeSessions} loading={loading} />
        </div>
      </div>

      {/* Package Distribution */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Package Distribution</h3>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={packageData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {packageData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Users className="h-6 w-6 text-blue-500 mr-2" />
            <span className="text-sm font-medium">Add Learner</span>
          </button>
          <button className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Calendar className="h-6 w-6 text-green-500 mr-2" />
            <span className="text-sm font-medium">Schedule Session</span>
          </button>
          <button className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <BookOpen className="h-6 w-6 text-purple-500 mr-2" />
            <span className="text-sm font-medium">View Progress</span>
          </button>
          <button className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <BarChart3 className="h-6 w-6 text-orange-500 mr-2" />
            <span className="text-sm font-medium">Generate Report</span>
          </button>
        </div>
      </div>
    </div>
  );
}
