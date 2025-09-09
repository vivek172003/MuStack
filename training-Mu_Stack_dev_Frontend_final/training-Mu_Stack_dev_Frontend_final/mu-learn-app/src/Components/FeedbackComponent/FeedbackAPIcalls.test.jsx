import { describe, it, expect, vi } from 'vitest';
import axios from 'axios';
import { submitFeedback } from './FeedbackAPIcalls';

// Mock axios
vi.mock('axios');

describe('submitFeedback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('submits feedback successfully', async () => {
    const feedbackData = {
      courseID: 123,
      ratings: 3,
      feedback: 'Great course!',
    };
    const sessionID = 'test-session';
    const mockResponse = { data: { id: 'feedback123' } };
    axios.post.mockResolvedValue(mockResponse);

    const result = await submitFeedback(feedbackData, sessionID);

    expect(axios.post).toHaveBeenCalledWith(
      expect.any(String),
      feedbackData,
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionID}`,
        },
      }
    );
    expect(result).toEqual({ success: true, data: mockResponse.data });
  });

  it('handles API error', async () => {
    const feedbackData = {
      courseID: 123,
      ratings: 3,
      feedback: 'Great course!',
    };
    const sessionID = 'test-session';
    axios.post.mockRejectedValue(new Error('Network error'));

    const result = await submitFeedback(feedbackData, sessionID);

    expect(axios.post).toHaveBeenCalledWith(
      expect.any(String),
      feedbackData,
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionID}`,
        },
      }
    );
    expect(result).toEqual({
      success: false,
      error: 'Failed to submit feedback. Please try again later.',
    });
  });

  it('handles empty sessionID', async () => {
    const feedbackData = {
      courseID: 123,
      ratings: 3,
      feedback: 'Great course!',
    };
    const sessionID = '';
    axios.post.mockRejectedValue(new Error('Unauthorized'));

    const result = await submitFeedback(feedbackData, sessionID);

    expect(axios.post).toHaveBeenCalledWith(
      expect.any(String),
      feedbackData,
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer `,
        },
      }
    );
    expect(result).toEqual({
      success: false,
      error: 'Failed to submit feedback. Please try again later.',
    });
  });

  it('handles malformed feedback data', async () => {
    const feedbackData = {};
    const sessionID = 'test-session';
    axios.post.mockRejectedValue(new Error('Bad request'));

    const result = await submitFeedback(feedbackData, sessionID);

    expect(axios.post).toHaveBeenCalledWith(
      expect.any(String),
      feedbackData,
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionID}`,
        },
      }
    );
    expect(result).toEqual({
      success: false,
      error: 'Failed to submit feedback. Please try again later.',
    });
  });
});