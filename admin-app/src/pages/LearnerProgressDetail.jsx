import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Printer, User, TrendingUp, BarChart3 } from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';

export default function LearnerProgressDetail() {
  const { learnerId } = useParams();
  const navigate = useNavigate();
  const [learner, setLearner] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLearnerProgress();
  }, [learnerId]);

  const fetchLearnerProgress = async () => {
    try {
      setLoading(true);
      const response = await endpoints.progress.getAll();
      const progressData = response.data.data || response.data || [];
      
      // Filter and group by this learner
      const learnerProgress = progressData.filter(record => 
        record.learner_id === parseInt(learnerId)
      );

      if (learnerProgress.length === 0) {
        toast.error('No progress data found for this learner');
        navigate('/progress');
        return;
      }

      // Sort by date
      learnerProgress.sort((a, b) => {
        const dateA = new Date(a.session_date || a.timestamp || 0);
        const dateB = new Date(b.session_date || b.timestamp || 0);
        return dateA - dateB;
      });

      // Calculate scores and group data
      const tests = learnerProgress.map((record, index) => {
        const rulesCorrect = record.correct_rule || 0;
        const rulesTotal = record.total_rule || 28;
        const signsCorrect = record.correct_sign || 0;
        const signsTotal = record.total_sign || 28;
        const controlsCorrect = record.correct_control || 0;
        const controlsTotal = record.total_control || 8;

        const rulesPercentage = rulesTotal > 0 ? (rulesCorrect / rulesTotal) * 100 : 0;
        const signsPercentage = signsTotal > 0 ? (signsCorrect / signsTotal) * 100 : 0;
        const controlsPercentage = controlsTotal > 0 ? (controlsCorrect / controlsTotal) * 100 : 0;
        const overallPercentage = (rulesPercentage + signsPercentage + controlsPercentage) / 3;

        const passed = rulesCorrect >= 22 && signsCorrect >= 23 && controlsCorrect >= 6;

        return {
          testNumber: index + 1,
          ...record,
          score: Math.round(overallPercentage),
          passed,
          rulesPercentage: Math.round(rulesPercentage),
          signsPercentage: Math.round(signsPercentage),
          controlsPercentage: Math.round(controlsPercentage),
          rulesCorrect,
          rulesTotal,
          signsCorrect,
          signsTotal,
          controlsCorrect,
          controlsTotal
        };
      });

      const totalScore = tests.reduce((sum, test) => sum + test.score, 0);
      const averageScore = Math.round(totalScore / tests.length);
      const passedCount = tests.filter(t => t.passed).length;
      const failedCount = tests.filter(t => !t.passed).length;

      setLearner({
        learnerId: parseInt(learnerId),
        learnerName: learnerProgress[0].learner_name || learnerProgress[0].learner_username || `Learner ${learnerId}`,
        tests,
        averageScore,
        totalTests: tests.length,
        passedCount,
        failedCount
      });
    } catch (error) {
      console.error('Error fetching learner progress:', error);
      toast.error('Failed to fetch learner progress');
      navigate('/progress');
    } finally {
      setLoading(false);
    }
  };

  const formatDateDisplay = (dateInput) => {
    if (!dateInput) return null;
    const parsedDate = new Date(dateInput);
    if (Number.isNaN(parsedDate.getTime())) {
      return null;
    }
    return parsedDate.toLocaleDateString();
  };

  const formatTime = (timeValue) => {
    if (!timeValue) return null;
    const timeString = typeof timeValue === 'string' ? timeValue : String(timeValue);
    const [hours, minutes] = timeString.split(':');
    if (!hours || !minutes) return null;
    return `${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}`;
  };

  const formatSessionRange = (test) => {
    const datePart = formatDateDisplay(`${test.session_date}T00:00:00Z`) || formatDateDisplay(test.timestamp) || 'Date N/A';
    const start = formatTime(test.session_start_time);
    const end = formatTime(test.session_end_time);
    if (start && end) {
      return `${datePart} • ${start} - ${end}`;
    }
    if (start) {
      return `${datePart} • ${start}`;
    }
    return datePart;
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!learner) {
    return null;
  }

  const chartData = learner.tests.map((test) => ({
    test: `Test ${test.testNumber}`,
    score: test.score,
    average: learner.averageScore,
    rules: test.rulesPercentage,
    signs: test.signsPercentage,
    controls: test.controlsPercentage,
    date: formatDateDisplay(test.session_date || test.timestamp) || 'N/A'
  }));

  return (
    <div className="space-y-6 print:space-y-4">
      {/* Header - Hidden when printing */}
      <div className="flex justify-between items-center print:hidden">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/progress')}
            className="btn btn-secondary flex items-center"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Progress
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Learner Progress Report</h1>
            <p className="text-gray-600">Detailed test summary and performance analysis</p>
          </div>
        </div>
        <button
          onClick={handlePrint}
          className="btn btn-primary flex items-center"
        >
          <Printer className="h-4 w-4 mr-2" />
          Print Report
        </button>
      </div>

      {/* Learner Summary Card */}
      <div className="bg-white rounded-lg shadow p-6 print:shadow-none print:border print:border-gray-300">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
              <User className="h-5 w-5 text-primary-600" />
              {learner.learnerName}
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Learner ID: {learner.learnerId} • {learner.totalTests} test{learner.totalTests !== 1 ? 's' : ''} completed
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">Average Score</p>
            <p className="text-3xl font-bold text-primary-600">{learner.averageScore}%</p>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-gray-50 rounded-lg p-4 text-center">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Total Tests</p>
            <p className="text-2xl font-semibold text-gray-900 mt-2">{learner.totalTests}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4 text-center">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Passed</p>
            <p className="text-2xl font-semibold text-green-600 mt-2">{learner.passedCount}</p>
          </div>
          <div className="bg-red-50 rounded-lg p-4 text-center">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Failed</p>
            <p className="text-2xl font-semibold text-red-600 mt-2">{learner.failedCount}</p>
          </div>
          <div className="bg-primary-50 rounded-lg p-4 text-center">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Pass Rate</p>
            <p className="text-2xl font-semibold text-primary-600 mt-2">
              {learner.totalTests > 0 ? Math.round((learner.passedCount / learner.totalTests) * 100) : 0}%
            </p>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6 print:grid-cols-1">
          {/* Bar Chart */}
          <div className="bg-gray-50 rounded-lg p-4 print:bg-white print:border print:border-gray-300">
            <h4 className="text-sm font-semibold text-gray-700 mb-4">Test Score Progression</h4>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="test" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip 
                  formatter={(value) => [`${value}%`, 'Score']}
                  labelFormatter={(label) => `${label}`}
                />
                <Bar 
                  dataKey="score" 
                  fill="#3B82F6" 
                  name="Score (%)"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Line Chart */}
          <div className="bg-gray-50 rounded-lg p-4 print:bg-white print:border print:border-gray-300">
            <h4 className="text-sm font-semibold text-gray-700 mb-4">Score Trend</h4>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="test" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip 
                  formatter={(value) => [`${value}%`, 'Score']}
                  labelFormatter={(label) => `${label}`}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="score" 
                  stroke="#10B981" 
                  strokeWidth={3}
                  dot={{ fill: '#10B981', r: 5 }}
                  name="Score (%)"
                />
                <Line 
                  type="monotone" 
                  dataKey="average" 
                  stroke="#F59E0B" 
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  name={`Average (${learner.averageScore}%)`}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Detailed Test Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Test #
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Module
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Score
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Breakdown
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Result
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Session
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {learner.tests.map((test) => (
                <tr key={test.progress_id || test.testNumber} className="hover:bg-gray-50">
                  <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                    Test {test.testNumber}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                    {formatDateDisplay(test.session_date || test.timestamp) || 'N/A'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    {test.module_name || 'N/A'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm">
                    <div className="flex items-center">
                      <div className="w-24 bg-gray-200 rounded-full h-2 mr-2">
                        <div 
                          className={`h-2 rounded-full ${
                            test.passed ? 'bg-green-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${test.score}%` }}
                        ></div>
                      </div>
                      <span className="font-medium text-gray-900">{test.score}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-600">
                    <div className="flex flex-wrap gap-1">
                      <span className={`px-2 py-1 rounded ${
                        test.rulesCorrect >= 22 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-red-100 text-red-700'
                      }`}>
                        R: {test.rulesCorrect}/{test.rulesTotal} ({test.rulesPercentage}%)
                      </span>
                      <span className={`px-2 py-1 rounded ${
                        test.signsCorrect >= 23 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-red-100 text-red-700'
                      }`}>
                        S: {test.signsCorrect}/{test.signsTotal} ({test.signsPercentage}%)
                      </span>
                      <span className={`px-2 py-1 rounded ${
                        test.controlsCorrect >= 6 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-red-100 text-red-700'
                      }`}>
                        C: {test.controlsCorrect}/{test.controlsTotal} ({test.controlsPercentage}%)
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      test.passed
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {test.passed ? 'PASSED' : 'FAILED'}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                    {formatSessionRange(test)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Print Footer */}
      <div className="hidden print:block text-center text-xs text-gray-500 mt-4">
        <p>Generated on {new Date().toLocaleString()}</p>
        <p>Bakubung Learners - Progress Report</p>
      </div>
    </div>
  );
}

