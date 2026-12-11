
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

describe('API basics', () => {
  // Test 1: Unknown routes should return JSON 404
  it('returns a JSON 404 for an unknown route', async () => {
    const response = await request(createApp()).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });

  // Test 2: Malformed JSON should return JSON 400
  it('returns a JSON 400 for malformed JSON', async () => {
    const response = await request(createApp())
      .post('/api/events')
      .set('Content-Type', 'application/json')
      .send('{"name":');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: 'INVALID_JSON',
        message: 'Request body is not valid JSON',
      },
    });
  });
});
