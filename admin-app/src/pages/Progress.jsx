import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Edit, Trash2, BarChart3, AlertTriangle, CheckCircle, RefreshCw, CalendarDays, MapPin, FileText, Printer, ExternalLink } from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';

export default function Progress() {
  const navigate = useNavigate();
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [locationFilter, setLocationFilter] = useState('');
  const [matchRegistrationDate, setMatchRegistrationDate] = useState(true);
  const [dailyReport, setDailyReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [lastReportGeneratedAt, setLastReportGeneratedAt] = useState(null);
  const [forceExpandForPrint, setForceExpandForPrint] = useState(false);
  const [hoveredRow, setHoveredRow] = useState(null);

  useEffect(() => {
    fetchProgress();
  }, []);

  useEffect(() => {
    const handleBeforePrint = () => {
      setForceExpandForPrint(true);
    };

    const handleAfterPrint = () => {
      setForceExpandForPrint(false);
    };

    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);

    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  const fetchProgress = async () => {
    try {
      setLoading(true);
      const response = await endpoints.progress.getAll();
      // Handle both old and new response formats
      const progressData = response.data.data || response.data || [];
      setProgress(progressData);
      logProgressData(progressData); // Debug log
    } catch (error) {
      console.error('Error fetching progress:', error);
      toast.error('Failed to fetch progress data');
    } finally {
      setLoading(false);
    }
  };

  const calculateProgressPercentage = (record) => {
    // Test structure: Rules (28q, pass 22), Signs (28q, pass 23), Controls (8q, pass 6)
    const rulesCorrect = record.correct_rule || 0;
    const rulesTotal = record.total_rule || 28; // Default to 28 if not specified
    const signsCorrect = record.correct_sign || 0;
    const signsTotal = record.total_sign || 28; // Default to 28 if not specified
    const controlsCorrect = record.correct_control || 0;
    const controlsTotal = record.total_control || 8; // Default to 8 if not specified
    
    // Calculate individual section percentages
    const rulesPercentage = rulesTotal > 0 ? (rulesCorrect / rulesTotal) * 100 : 0;
    const signsPercentage = signsTotal > 0 ? (signsCorrect / signsTotal) * 100 : 0;
    const controlsPercentage = controlsTotal > 0 ? (controlsCorrect / controlsTotal) * 100 : 0;
    
    // Calculate overall progress (average of all sections)
    const totalSections = 3;
    const overallPercentage = (rulesPercentage + signsPercentage + controlsPercentage) / totalSections;
    
    // If we have detailed breakdown, use it
    if (rulesTotal > 0 || signsTotal > 0 || controlsTotal > 0) {
      return Math.round(overallPercentage);
    }
    
    // If no detailed breakdown, use quiz_score as percentage
    if (record.quiz_score !== null && record.quiz_score !== undefined) {
      return Math.round(record.quiz_score);
    }
    
    // If completion_status is true, assume 100% progress
    if (record.completion_status === true) {
      return 100;
    }
    
    return 0;
  };

  // Debug function to log the data structure
  const logProgressData = (data) => {
    console.log('Progress data structure:', data);
    if (data && data.length > 0) {
      console.log('Sample record:', data[0]);
      console.log('Learner name in first record:', data[0].learner_name);
      console.log('Learner username in first record:', data[0].learner_username);
    }
  };

  // Function to determine if learner passed the test
  const getTestResult = (record) => {
    const rulesCorrect = record.correct_rule || 0;
    const signsCorrect = record.correct_sign || 0;
    const controlsCorrect = record.correct_control || 0;
    
    // Pass marks: Rules (22/28), Signs (23/28), Controls (6/8)
    const rulesPassed = rulesCorrect >= 22;
    const signsPassed = signsCorrect >= 23;
    const controlsPassed = controlsCorrect >= 6;
    
    // All sections must be passed to pass the overall test
    return rulesPassed && signsPassed && controlsPassed;
  };

  // Function to get failed categories
  const getFailedCategories = (record) => {
    const rulesCorrect = record.correct_rule || 0;
    const signsCorrect = record.correct_sign || 0;
    const controlsCorrect = record.correct_control || 0;
    
    const failedCategories = [];
    
    if (rulesCorrect < 22) failedCategories.push('rules');
    if (signsCorrect < 23) failedCategories.push('signs');
    if (controlsCorrect < 6) failedCategories.push('controls');
    
    return failedCategories;
  };

  // Function to get category score styling
  const getCategoryScoreStyle = (category, record) => {
    const failedCategories = getFailedCategories(record);
    const isFailed = failedCategories.includes(category);
    
    if (isFailed) {
      return 'text-red-600 font-semibold bg-red-50 px-1 rounded';
    }
    return 'text-gray-500';
  };

  // Function to render category score with icon
  const renderCategoryScore = (category, record) => {
    const failedCategories = getFailedCategories(record);
    const isFailed = failedCategories.includes(category);
    
    let score, total;
    switch (category) {
      case 'rules':
        score = record.correct_rule || 0;
        total = 28;
        break;
      case 'signs':
        score = record.correct_sign || 0;
        total = 28;
        break;
      case 'controls':
        score = record.correct_control || 0;
        total = 8;
        break;
      default:
        return null;
    }
    
    return (
      <span className={`flex items-center ${getCategoryScoreStyle(category, record)}`}>
        {isFailed ? (
          <AlertTriangle className="h-3 w-3 mr-1 text-red-600" />
        ) : (
          <CheckCircle className="h-3 w-3 mr-1 text-green-600" />
        )}
        {category === 'rules' ? 'R' : category === 'signs' ? 'S' : 'C'}: {score}/{total}
      </span>
    );
  };

  const formatPercentage = (value) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return '0%';
    }
    return `${Math.round(numeric)}%`;
  };

  const formatDecimal = (value) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return '0.0';
    }
    return numeric.toFixed(1);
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
    const datePart =
      formatDateDisplay(`${test.sessionDate}T00:00:00Z`) ||
      formatDateDisplay(test.timestamp) ||
      'Date N/A';

    const start = formatTime(test.sessionStartTime);
    const end = formatTime(test.sessionEndTime);

    if (start && end) {
      return `${datePart} • ${start} - ${end}`;
    }
    if (start) {
      return `${datePart} • ${start}`;
    }
    return datePart;
  };

  const handleGenerateDailyReport = async () => {
    if (!selectedDate) {
      toast.error('Please choose a date to generate the report.');
      return;
    }

    try {
      setReportLoading(true);
      const params = {
        date: selectedDate,
        match_registration: matchRegistrationDate,
      };
      if (locationFilter) {
        params.location = locationFilter;
      }

      const response = await endpoints.progress.getDailyReport(params);
      const reportData = response.data?.data || response.data;
      setDailyReport(reportData);
      setLastReportGeneratedAt(new Date().toISOString());

      if (!reportData?.learners?.length) {
        toast.success('Report generated. No learners found for the selected filters.');
      } else {
        toast.success('Daily progress report generated.');
      }
    } catch (error) {
      console.error('Error generating daily progress report:', error);
      toast.error('Unable to generate the daily report.');
    } finally {
      setReportLoading(false);
    }
  };

  const handlePrintReport = () => {
    if (!dailyReport) {
      toast.error('Generate the daily report before printing.');
      return;
    }
    window.print();
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this progress record?')) {
      try {
        await endpoints.progress.delete(id);
        toast.success('Progress record deleted successfully');
        fetchProgress();
      } catch (error) {
        toast.error('Failed to delete progress record');
      }
    }
  };

  const filteredProgress = progress.filter(record =>
    record.learner_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    record.module_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const hasReportData = dailyReport?.learners?.length > 0;
  const reportFocusKeys = new Set(
    dailyReport?.summary?.topFocusAreas?.map((area) => area.key) || []
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Progress Tracking</h1>
          <p className="text-gray-600">Monitor learner progress and performance</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={fetchProgress}
            className="btn btn-secondary flex items-center"
            title="Refresh data"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </button>
          <button className="btn btn-primary flex items-center">
            <Plus className="h-4 w-4 mr-2" />
            Add Progress
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 print:hidden">
        <div className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search progress records..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 space-y-4 print:hidden">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="w-full sm:w-48">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Test date
            </label>
            <div className="relative">
              <CalendarDays className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4 pointer-events-none" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="input pl-10 w-full"
              />
            </div>
          </div>

          <div className="flex-1 min-w-[220px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Location keyword
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4 pointer-events-none" />
              <input
                type="text"
                placeholder="e.g. Winbek, Kimba"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="input pl-10 w-full"
              />
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Matches learner address or notes captured on the test session.
            </p>
          </div>

          <label className="flex items-center space-x-2 text-sm text-gray-600 cursor-pointer">
            <input
              type="checkbox"
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              checked={matchRegistrationDate}
              onChange={(e) => setMatchRegistrationDate(e.target.checked)}
            />
            <span>Registration date must match test date</span>
          </label>

          <button
            onClick={handleGenerateDailyReport}
            disabled={reportLoading}
            className="btn btn-primary flex items-center"
          >
            <FileText className="h-4 w-4 mr-2" />
            {reportLoading ? 'Generating...' : 'Generate Daily Report'}
          </button>
          <button
            onClick={handlePrintReport}
            disabled={!dailyReport}
            className="btn btn-secondary flex items-center"
          >
            <Printer className="h-4 w-4 mr-2" />
            Print Report
          </button>
        </div>
        {lastReportGeneratedAt && (
          <p className="text-xs text-gray-500">
            Last generated: {new Date(lastReportGeneratedAt).toLocaleString()}
          </p>
        )}
      </div>

      {dailyReport && (
        <div className="bg-white rounded-lg shadow p-6 space-y-6 daily-report">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary-600" />
                Daily Report Overview
              </h2>
              <p className="text-sm text-gray-600">
                For {dailyReport.date || selectedDate}
                {dailyReport.location ? ` • Location filter: ${dailyReport.location}` : ''}
                {dailyReport.filters?.matchRegistrationDate ? ' • Registration matched' : ''}
              </p>
            </div>
            <div className="text-sm text-gray-500">
              {hasReportData
                ? `${dailyReport.summary.totalLearners} learner${dailyReport.summary.totalLearners === 1 ? '' : 's'}`
                : 'No learners found'}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 summary-grid report-metrics">
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500">Total learners</p>
              <p className="mt-2 text-2xl font-semibold text-gray-900">
                {dailyReport.summary.totalLearners}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500">Tests written</p>
              <p className="mt-2 text-2xl font-semibold text-gray-900">
                {dailyReport.summary.totalTests}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500">Average score</p>
              <p className="mt-2 text-2xl font-semibold text-gray-900">
                {formatDecimal(dailyReport.summary.averageScore)}%
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500">Pass rate</p>
              <p className="mt-2 text-2xl font-semibold text-gray-900">
                {formatPercentage(dailyReport.summary.passRate)}
              </p>
            </div>
          </div>

          {dailyReport.summary.highestScoreLearner && (
            <div className="rounded-lg border border-primary-100 bg-primary-50 p-4">
              <p className="text-sm text-primary-700">
                Highest score: {dailyReport.summary.highestScore}% by{' '}
                <span className="font-semibold">{dailyReport.summary.highestScoreLearner.name}</span>
                {dailyReport.summary.highestScoreLearner.module
                  ? ` on ${dailyReport.summary.highestScoreLearner.module}`
                  : ''}
              </p>
            </div>
          )}

          <div className="report-category-section">
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">
              Category performance
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 report-category-grid">
              {Object.entries(dailyReport.summary.categoryAverages).map(([key, data]) => {
                const needsAttention = reportFocusKeys.has(key);
                return (
                  <div
                    key={key}
                    className={`rounded-lg border p-4 ${
                      needsAttention ? 'border-amber-300 bg-amber-50' : 'border-gray-200'
                    }`}
                  >
                    <p className="text-xs uppercase tracking-wide text-gray-500">{data.label}</p>
                    <p className="mt-2 text-xl font-semibold text-gray-900">
                      {formatDecimal(data.average)}%
                    </p>
                    {needsAttention && (
                      <p className="text-xs font-medium text-amber-700 mt-1">
                        Needs extra focus today
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 report-learners">
            {hasReportData ? (
              dailyReport.learners.map((learner) => (
                <details
                  key={learner.learnerId}
                  className="rounded-lg border border-gray-200 learner-card"
                  open={forceExpandForPrint || learner.summary.focusAreas.length > 0}
                >
                  <summary className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-4 cursor-pointer">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{learner.learnerName}</p>
                      <p className="text-xs text-gray-500">
                        {learner.summary.totalTests} test{learner.summary.totalTests === 1 ? '' : 's'} •
                        Average {formatDecimal(learner.summary.averageScore)}%
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                      {learner.summary.focusAreas.length > 0 ? (
                        <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-medium">
                          Focus: {learner.summary.focusAreas
                            .map((area) => learner.summary.categoryAverages[area]?.label)
                            .filter(Boolean)
                            .join(', ')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-green-100 text-green-800 px-3 py-1 text-xs font-medium">
                          Balanced progress
                        </span>
                      )}
                      {learner.tests[0]?.sessionDate && (
                        <span className="inline-flex items-center text-xs text-gray-500">
                          <CalendarDays className="h-3 w-3 mr-1" />
                          {learner.tests[0].sessionDate}
                        </span>
                      )}
                    </div>
                  </summary>
                  <div className="px-4 pb-4 space-y-4">
                    <p className="text-sm text-gray-700">{learner.summary.message}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                      {learner.address && (
                        <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-700 px-2 py-1 rounded-full">
                          <MapPin className="h-3 w-3" />
                          {learner.address}
                        </span>
                      )}
                      {learner.registrationDate && (
                        <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-700 px-2 py-1 rounded-full">
                          Registered {new Date(learner.registrationDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {Object.entries(learner.summary.categoryAverages).map(([key, data]) => (
                        <div key={key} className="rounded-lg border border-gray-200 p-3">
                          <p className="text-xs uppercase tracking-wide text-gray-500">{data.label}</p>
                          <p className="mt-1 text-lg font-semibold text-gray-900">
                            {formatDecimal(data.average)}%
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200 learner-tests-table">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Module/Test
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Score
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Progress
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Result
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Breakdown
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Session
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {learner.tests.map((test) => (
                            <tr key={test.progressId || test.moduleName}>
                              <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                                {test.moduleName || 'Test'}
                              </td>
                              <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                                {test.quizScore !== null && test.quizScore !== undefined
                                  ? `${formatDecimal(test.quizScore)}%`
                                  : 'N/A'}
                              </td>
                              <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                                {formatPercentage(test.progressPercentage)}
                              </td>
                              <td className="px-4 py-2 whitespace-nowrap">
                                <span
                                  className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                    test.passed
                                      ? 'bg-green-100 text-green-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {test.passed ? 'Passed' : 'Needs Work'}
                                </span>
                              </td>
                              <td className="px-4 py-2 whitespace-nowrap text-xs text-gray-600">
                                <div className="flex flex-wrap gap-2">
                                  {Object.entries(test.categories).map(([key, data]) => (
                                    <span
                                      key={key}
                                      className={`inline-flex items-center gap-1 rounded-full px-2 py-1 ${
                                        data.passed
                                          ? 'bg-green-50 text-green-700'
                                          : 'bg-red-50 text-red-700'
                                      }`}
                                    >
                                      {data.label.split(' ')[0]}: {formatPercentage(data.percentage)}
                                    </span>
                                  ))}
                                </div>
                              </td>
                              <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-600">
                                {formatSessionRange(test)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </details>
              ))
            ) : (
              <div className="text-sm text-gray-500">
                No learner progress records matched your filters for this day.
              </div>
            )}
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden print:hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Learner
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Module
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Progress
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Score
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredProgress.map((record) => (
                <tr 
                  key={record.progress_id} 
                  className={`hover:bg-primary-50 cursor-pointer transition-colors ${
                    hoveredRow === record.progress_id ? 'bg-primary-50' : ''
                  }`}
                  onMouseEnter={() => setHoveredRow(record.progress_id)}
                  onMouseLeave={() => setHoveredRow(null)}
                  onClick={(e) => {
                    // Don't navigate if clicking on action buttons
                    if (e.target.closest('button')) {
                      return;
                    }
                    navigate(`/progress/learner/${record.learner_id}`);
                  }}
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button 
                        className="text-primary-600 hover:text-primary-900"
                        title="Edit progress record"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(record.progress_id);
                        }}
                        className="text-red-600 hover:text-red-900"
                        title="Delete progress record"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/progress/learner/${record.learner_id}`);
                        }}
                        className="text-blue-600 hover:text-blue-900"
                        title="View detailed progress report"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 flex items-center gap-2">
                      {record.learner_name || record.learner_username || `Learner ID: ${record.learner_id}` || 'Unknown'}
                      {hoveredRow === record.progress_id && (
                        <span className="text-xs text-primary-600 flex items-center gap-1">
                          <ExternalLink className="h-3 w-3" />
                          Click to view details
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {record.module_name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <BarChart3 className="h-5 w-5 text-gray-400 mr-2" />
                      <div className="w-32 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-primary-600 h-2 rounded-full" 
                          style={{ width: `${calculateProgressPercentage(record) || 0}%` }}
                        ></div>
                      </div>
                      <span className="ml-2 text-sm text-gray-600">
                        {calculateProgressPercentage(record) || 0}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div className="flex flex-col">
                      <span className="font-medium">{record.quiz_score || 'N/A'}</span>
                      {record.correct_rule !== undefined && (
                        <div className="text-xs space-y-1">
                          {renderCategoryScore('rules', record)}
                          {renderCategoryScore('signs', record)}
                          {renderCategoryScore('controls', record)}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col space-y-1">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        getTestResult(record)
                          ? 'bg-green-100 text-green-800' 
                          : record.completion_status === true
                          ? 'bg-red-100 text-red-800'
                          : record.completion_status === false
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {getTestResult(record) ? 'PASSED' : 
                         record.completion_status === true ? 'FAILED' : 
                         record.completion_status === false ? 'In Progress' : 
                         'Not Started'}
                      </span>
                      {record.correct_rule !== undefined && !getTestResult(record) && (
                        <span className="text-xs text-red-600 font-medium">
                          Failed: {getFailedCategories(record).join(', ').toUpperCase()}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
