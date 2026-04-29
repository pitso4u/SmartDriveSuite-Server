const CATEGORY_CONFIG = {
    rules: {
        correctKey: 'correct_rule',
        totalKey: 'total_rule',
        passMark: 22,
        defaultTotal: 28,
        label: 'Rules & Regulations',
    },
    signs: {
        correctKey: 'correct_sign',
        totalKey: 'total_sign',
        passMark: 23,
        defaultTotal: 28,
        label: 'Road Signs',
    },
    controls: {
        correctKey: 'correct_control',
        totalKey: 'total_control',
        passMark: 6,
        defaultTotal: 8,
        label: 'Vehicle Controls',
    },
};

const DEFAULT_REPORT = {
    date: null,
    location: null,
    filters: {
        matchRegistrationDate: false,
    },
    summary: {
        totalLearners: 0,
        totalTests: 0,
        averageScore: 0,
        passRate: 0,
        highestScore: null,
        highestScoreLearner: null,
        categoryAverages: Object.fromEntries(
            Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => [key, { label: cfg.label, average: 0 }])
        ),
        topFocusAreas: [],
    },
    learners: [],
};

const formatList = (items) => {
    if (items.length <= 1) {
        return items[0] || '';
    }
    return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
};

const round = (value, decimals = 1) => {
    if (value === null || value === undefined || Number.isNaN(value)) {
        return 0;
    }
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
};

const safeNumber = (value, fallback = 0) => {
    if (value === null || value === undefined || value === '') {
        return fallback;
    }
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : fallback;
};

const normalizeDateValue = (value) => {
    if (!value) {
        return null;
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return null;
    }
    return date.toISOString().split('T')[0];
};

const normalizeTimeValue = (value) => {
    if (!value && value !== 0) {
        return null;
    }
    if (typeof value === 'string') {
        const match = value.match(/^(\d{1,2}):(\d{2})/);
        if (match) {
            return `${match[1].padStart(2, '0')}:${match[2]}`;
        }
    }
    return value;
};

const calculateCategoryStats = (record) => {
    return Object.entries(CATEGORY_CONFIG).reduce((acc, [key, cfg]) => {
        const correct = safeNumber(record[cfg.correctKey], 0);
        const totalRaw = record[cfg.totalKey];
        const total = totalRaw === null || totalRaw === undefined ? cfg.defaultTotal : safeNumber(totalRaw, cfg.defaultTotal);
        const percentage = total > 0 ? (correct / total) * 100 : 0;
        const passed = correct >= cfg.passMark;

        acc[key] = {
            correct,
            total,
            percentage,
            passed,
            label: cfg.label,
        };
        return acc;
    }, {});
};

const calculateProgressPercentage = (record) => {
    const categories = calculateCategoryStats(record);
    const percentages = Object.values(categories).map((category) => category.percentage);
    const overall = percentages.reduce((sum, value) => sum + value, 0) / percentages.length;
    if (Number.isFinite(overall) && overall > 0) {
        return Math.round(overall);
    }

    if (record.quiz_score !== null && record.quiz_score !== undefined) {
        return Math.round(safeNumber(record.quiz_score, 0));
    }

    if (record.completion_status === true) {
        return 100;
    }

    return 0;
};

const determineTestResult = (record) => {
    const categories = calculateCategoryStats(record);
    return Object.values(categories).every((category) => category.passed);
};

const buildLearnerMessage = (summary) => {
    const { categoryAverages, focusAreas, strengths } = summary;

    if (focusAreas.length > 0) {
        const focusNames = focusAreas.map((area) => categoryAverages[area].label);
        const focusString = formatList(focusNames);
        if (strengths.length > 0) {
            const strengthNames = strengths.map((area) => categoryAverages[area].label);
            return `Focus more on ${focusString}. You're doing well in ${formatList(strengthNames)}—keep building on that confidence.`;
        }
        return `Focus more on ${focusString}. Consistent revision there will strengthen your overall performance.`;
    }

    const perfectCategories = strengths.filter((area) => round(categoryAverages[area].average, 1) >= 99);
    if (perfectCategories.length > 0) {
        const perfectNames = perfectCategories.map((area) => categoryAverages[area].label);
        return `Outstanding work on ${formatList(perfectNames)}—you're consistently scoring full marks. Keep that momentum going!`;
    }

    if (strengths.length > 0) {
        const strengthNames = strengths.map((area) => categoryAverages[area].label);
        return `Great job! Keep up the strong performance in ${formatList(strengthNames)} while maintaining steady practice elsewhere.`;
    }

    return 'Solid progress overall. Stay consistent with your revision plan to keep improving.';
};

const buildLearnerSummaries = (learners) => {
    learners.forEach((learner) => {
        const validScores = learner.tests
            .map((test) => safeNumber(test.quizScore, null))
            .filter((score) => score !== null);
        const totalScore = validScores.reduce((sum, value) => sum + value, 0);
        const averageScore = validScores.length ? totalScore / validScores.length : 0;

        const passedTests = learner.tests.filter((test) => test.passed).length;
        const highestTest = learner.tests.reduce((best, current) => {
            if (!best) return current;
            const bestScore = safeNumber(best.quizScore, 0);
            const currentScore = safeNumber(current.quizScore, 0);
            if (currentScore > bestScore) return current;
            if (currentScore === bestScore) {
                const bestDate = best.sessionDate || best.timestamp || '';
                const currentDate = current.sessionDate || current.timestamp || '';
                return currentDate > bestDate ? current : best;
            }
            return best;
        }, null);

        const lowestTest = learner.tests.reduce((worst, current) => {
            if (!worst) return current;
            const worstScore = safeNumber(worst.quizScore, Infinity);
            const currentScore = safeNumber(current.quizScore, Infinity);
            if (currentScore < worstScore) return current;
            if (currentScore === worstScore) {
                const worstDate = worst.sessionDate || worst.timestamp || '';
                const currentDate = current.sessionDate || current.timestamp || '';
                return currentDate > worstDate ? current : worst;
            }
            return worst;
        }, null);

        const categoryTotals = Object.keys(CATEGORY_CONFIG).reduce((acc, key) => {
            acc[key] = { sum: 0, count: 0 };
            return acc;
        }, {});

        learner.tests.forEach((test) => {
            Object.entries(test.categories).forEach(([key, category]) => {
                categoryTotals[key].sum += category.percentage;
                categoryTotals[key].count += 1;
            });
        });

        const categoryAverages = Object.entries(categoryTotals).reduce((acc, [key, totals]) => {
            const average = totals.count ? totals.sum / totals.count : 0;
            acc[key] = {
                label: CATEGORY_CONFIG[key].label,
                average,
            };
            return acc;
        }, {});

        const focusAreas = Object.entries(categoryAverages)
            .filter(([, data]) => data.average < 80)
            .map(([key]) => key);

        const strengths = Object.entries(categoryAverages)
            .filter(([, data]) => data.average >= 90)
            .map(([key]) => key);

        learner.summary = {
            averageScore,
            passRate: learner.tests.length ? (passedTests / learner.tests.length) * 100 : 0,
            totalTests: learner.tests.length,
            testsPassed: passedTests,
            bestModule: highestTest ? highestTest.moduleName : null,
            bestScore: highestTest ? safeNumber(highestTest.quizScore, 0) : null,
            lowestModule: lowestTest ? lowestTest.moduleName : null,
            lowestScore: lowestTest ? safeNumber(lowestTest.quizScore, 0) : null,
            categoryAverages,
            focusAreas,
            strengths,
        };

        learner.summary.message = buildLearnerMessage(learner.summary);
    });
};

const buildDailySummary = (learners) => {
    if (!learners.length) {
        return DEFAULT_REPORT.summary;
    }

    const allTests = learners.flatMap((learner) => learner.tests);
    const totalTests = allTests.length;
    const totalLearners = learners.length;
    const passedTests = allTests.filter((test) => test.passed).length;

    const validScores = allTests
        .map((test) => safeNumber(test.quizScore, null))
        .filter((score) => score !== null);
    const totalScore = validScores.reduce((sum, score) => sum + score, 0);
    const averageScore = validScores.length ? totalScore / validScores.length : 0;

    const highestScoreTest = allTests.reduce((best, current) => {
        if (!best) return current;
        const bestScore = safeNumber(best.quizScore, 0);
        const currentScore = safeNumber(current.quizScore, 0);
        if (currentScore > bestScore) return current;
        if (currentScore === bestScore) {
            const bestDate = best.sessionDate || best.timestamp || '';
            const currentDate = current.sessionDate || current.timestamp || '';
            return currentDate > bestDate ? current : best;
        }
        return best;
    }, null);

    const overallCategoryTotals = Object.keys(CATEGORY_CONFIG).reduce((acc, key) => {
        acc[key] = { sum: 0, count: 0 };
        return acc;
    }, {});

    allTests.forEach((test) => {
        Object.entries(test.categories).forEach(([key, category]) => {
            overallCategoryTotals[key].sum += category.percentage;
            overallCategoryTotals[key].count += 1;
        });
    });

    const categoryAverages = Object.entries(overallCategoryTotals).reduce((acc, [key, totals]) => {
        const average = totals.count ? totals.sum / totals.count : 0;
        acc[key] = {
            label: CATEGORY_CONFIG[key].label,
            average,
        };
        return acc;
    }, {});

    const topFocusAreas = Object.entries(categoryAverages)
        .sort(([, a], [, b]) => a.average - b.average)
        .slice(0, 2)
        .map(([key, data]) => ({
            key,
            label: data.label,
            average: data.average,
        }));

    return {
        totalLearners,
        totalTests,
        averageScore,
        passRate: totalTests ? (passedTests / totalTests) * 100 : 0,
        highestScore: highestScoreTest ? safeNumber(highestScoreTest.quizScore, 0) : null,
        highestScoreLearner: highestScoreTest
            ? {
                  learnerId: highestScoreTest.learnerId,
                  name: highestScoreTest.learnerName,
                  module: highestScoreTest.moduleName,
              }
            : null,
        categoryAverages,
        topFocusAreas,
    };
};

const generateDailyProgressReport = (rows = [], options = {}) => {
    const { date = null, location = null, matchRegistrationDate = false } = options;

    if (!rows.length) {
        return {
            ...DEFAULT_REPORT,
            date,
            location,
            filters: { matchRegistrationDate },
        };
    }

    const learnersMap = new Map();

    rows.forEach((row) => {
        const learnerId = row.learner_id;
        if (!learnersMap.has(learnerId)) {
            learnersMap.set(learnerId, {
                learnerId,
                learnerName: row.learner_name || row.learner_username || `Learner ${learnerId}`,
                learnerUsername: row.learner_username,
                registrationDate: row.registration_date || null,
                address: row.address || null,
                tests: [],
            });
        }

        const learner = learnersMap.get(learnerId);
        const categories = calculateCategoryStats(row);
        const passed = Object.values(categories).every((category) => category.passed);

        learner.tests.push({
            progressId: row.progress_id || row.id,
            moduleName: row.module_name,
            quizScore: safeNumber(row.quiz_score, null),
            completionStatus: row.completion_status,
            passed,
            progressPercentage: calculateProgressPercentage(row),
            categories,
            instructorId: row.instructor_id || null,
            notes: row.notes || null,
            sessionDate: normalizeDateValue(row.session_date),
            timestamp: row.timestamp ? new Date(row.timestamp).toISOString() : null,
            sessionStartTime: normalizeTimeValue(row.session_start_time),
            sessionEndTime: normalizeTimeValue(row.session_end_time),
            learnerId,
            learnerName: learner.learnerName,
        });
    });

    const learners = Array.from(learnersMap.values()).sort((a, b) =>
        (a.learnerName || '').localeCompare(b.learnerName || '')
    );

    buildLearnerSummaries(learners);

    const summary = buildDailySummary(learners);

    return {
        date,
        location,
        filters: {
            matchRegistrationDate,
        },
        summary,
        learners,
    };
};

module.exports = {
    generateDailyProgressReport,
    calculateProgressPercentage,
    determineTestResult,
    CATEGORY_CONFIG,
};

