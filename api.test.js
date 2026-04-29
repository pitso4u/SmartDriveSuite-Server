const request = require('supertest');
const app = require('./server');

// Skipping legacy integration tests to avoid port conflicts with a running dev server.
describe.skip('API Endpoints', () => {
  let server;
  let createdLearnerId;

  beforeAll(done => {
    server = app.listen(3003, done);
  });

  afterAll(async () => {
    await server.close();
  });

  // Learners Endpoints
  describe('Learners', () => {
    beforeEach(async () => {
      // Code to initialize test data before each test case
    });

    afterEach(async () => {
      // Code to clean up test data after each test case
    });

    it('should create a new learner', async () => {
      const response = await request(app)
        .post('/api/learners')
        .send({
          username: 'testuser',
          password: 'testpassword',
          full_name: 'Test User',
          date_of_birth: '1990-01-01',
          email: 'testuser@example.com'
        });
      expect(response.statusCode).toBe(201);
      expect(response.body.message).toBe('Learner created successfully');

      createdLearnerId = response.body.learner_id; // Store the created learner's ID for later tests
    });

    it('should get all learners', async () => {
      const response = await request(app).get('/api/learners');
      expect(response.statusCode).toBe(200);
      expect(response.body).toBeInstanceOf(Array);
    });

    it('should get a specific learner by ID', async () => {
      const response = await request(app).get(`/api/learners/${createdLearnerId}`);
      expect(response.statusCode).toBe(200);
      expect(response.body.learner_id).toBe(createdLearnerId);
      expect(response.body.username).toBe('testuser');
      // Add more assertions for other learner properties if needed
    });

    it('should update a learner by ID', async () => {
      const response = await request(app)
        .put(`/api/learners/${createdLearnerId}`)
        .send({
          full_name: 'Updated Test User' 
          // Add other properties to update as needed
        });
      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe('Learner updated successfully');
    });

    it('should delete a learner by ID', async () => {
      const response = await request(app).delete(`/api/learners/${createdLearnerId}`);
      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe('Learner deleted successfully');
    });
  });
});
