const { generateDailyProgressReport } = require('../utils/progressReportUtils');

describe('generateDailyProgressReport', () => {
    const sampleRows = [
        {
            progress_id: 1,
            learner_id: 101,
            learner_name: 'Alice Mokoena',
            learner_username: 'alice.m',
            registration_date: '2024-11-08T00:00:00.000Z',
            address: 'Winbek Community Hall',
            module_name: 'Test 1',
            quiz_score: 70,
            completion_status: true,
            correct_rule: 21,
            total_rule: 28,
            correct_sign: 18,
            total_sign: 28,
            correct_control: 6,
            total_control: 8,
            session_date: '2024-11-08',
            timestamp: '2024-11-08T09:00:00.000Z',
            notes: 'Winbek morning session',
        },
        {
            progress_id: 2,
            learner_id: 101,
            learner_name: 'Alice Mokoena',
            learner_username: 'alice.m',
            registration_date: '2024-11-08T00:00:00.000Z',
            address: 'Winbek Community Hall',
            module_name: 'Test 2',
            quiz_score: 78,
            completion_status: true,
            correct_rule: 23,
            total_rule: 28,
            correct_sign: 20,
            total_sign: 28,
            correct_control: 7,
            total_control: 8,
            session_date: '2024-11-08',
            timestamp: '2024-11-08T13:00:00.000Z',
            notes: 'Winbek afternoon review',
        },
        {
            progress_id: 3,
            learner_id: 202,
            learner_name: 'Ben Khumalo',
            learner_username: 'ben.k',
            registration_date: '2024-11-07T00:00:00.000Z',
            address: 'Kimba Civic Centre',
            module_name: 'Test 1',
            quiz_score: 92,
            completion_status: true,
            correct_rule: 26,
            total_rule: 28,
            correct_sign: 26,
            total_sign: 28,
            correct_control: 8,
            total_control: 8,
            session_date: '2024-11-08',
            timestamp: '2024-11-08T10:30:00.000Z',
            notes: 'Kimba cohort',
        },
    ];

    it('builds daily and per-learner summaries from raw progress rows', () => {
        const report = generateDailyProgressReport(sampleRows, {
            date: '2024-11-08',
            location: 'Winbek',
            matchRegistrationDate: true,
        });

        expect(report.date).toBe('2024-11-08');
        expect(report.location).toBe('Winbek');
        expect(report.filters.matchRegistrationDate).toBe(true);

        expect(report.summary.totalLearners).toBe(2);
        expect(report.summary.totalTests).toBe(3);
        expect(report.summary.highestScore).toBe(92);
        expect(report.summary.highestScoreLearner.name).toBe('Ben Khumalo');
        expect(report.summary.categoryAverages.signs.average).toBeLessThan(
            report.summary.categoryAverages.rules.average
        );
        expect(report.summary.topFocusAreas[0].key).toBe('signs');

        const learnerNames = report.learners.map((learner) => learner.learnerName);
        expect(learnerNames).toEqual(['Alice Mokoena', 'Ben Khumalo']);

        const aliceReport = report.learners[0];
        expect(aliceReport.tests).toHaveLength(2);
        expect(aliceReport.summary.focusAreas).toContain('signs');
        expect(aliceReport.summary.totalTests).toBe(2);
        expect(aliceReport.summary.testsPassed).toBe(0);
        expect(aliceReport.summary.message).toMatch(/Focus more on/i);
        expect(aliceReport.tests[0].sessionDate).toBe('2024-11-08');

        const benReport = report.learners[1];
        expect(benReport.tests).toHaveLength(1);
        expect(benReport.summary.focusAreas).toHaveLength(0);
        expect(benReport.summary.strengths).toContain('controls');
    });

    it('returns an empty scaffold when no rows are provided', () => {
        const emptyReport = generateDailyProgressReport([], { date: '2024-11-08' });
        expect(emptyReport.summary.totalLearners).toBe(0);
        expect(emptyReport.summary.totalTests).toBe(0);
        expect(emptyReport.learners).toHaveLength(0);
        expect(emptyReport.filters.matchRegistrationDate).toBe(false);
    });
});

