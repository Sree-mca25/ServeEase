import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ContactPage } from '../pages/public/ContactPage';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../components/UIStates';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import api from '../api/client';

vi.mock('../api/client', () => {
  return {
    default: {
      get: vi.fn().mockRejectedValue(new Error('unauthenticated')),
      post: vi.fn(),
    },
    getApiError: (err, fallback) => err?.response?.data?.message || err?.message || fallback,
  };
});

function renderWithProviders(ui) {
  return render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

describe('ServeEase UI Components', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockRejectedValue(new Error('not logged in'));
  });

  test('renders loading, empty, error states and booking status badge', () => {
    const { rerender } = render(<LoadingState message="Fetching..." />);
    expect(screen.getByText('Fetching...')).toBeInTheDocument();

    rerender(<EmptyState title="No visits" description="Book your first pro." />);
    expect(screen.getByText('No visits')).toBeInTheDocument();

    const retry = vi.fn();
    rerender(<ErrorState message="Server down" onRetry={retry} />);
    expect(screen.getByText('Server down')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();

    rerender(<StatusBadge status="IN_PROGRESS" />);
    expect(screen.getByText('In Progress')).toBeInTheDocument();
  });

  test('ContactPage toggles FAQ accordion and submits message to API', async () => {
    api.post.mockResolvedValue({ data: { message: 'Message sent! Our team will get back to you soon.' } });
    const user = userEvent.setup();
    renderWithProviders(<ContactPage />);

    expect(screen.getByText('Talk to a person.')).toBeInTheDocument();
    expect(screen.getByText('Send a message')).toBeInTheDocument();

    // Toggle FAQ accordion
    await user.click(screen.getByRole('button', { name: 'How are providers approved?' }));
    expect(screen.getByText(/Every new provider submits their experience/i)).toBeInTheDocument();

    // Select topic pill & submit form
    await user.click(screen.getByRole('button', { name: 'Joining as a pro' }));
    await user.type(screen.getByLabelText('Your name'), 'Rohan Das');
    await user.type(screen.getByLabelText('Email'), 'rohan@example.com');
    await user.type(screen.getByLabelText('Message'), 'Interested in onboarding my plumbing team.');
    await user.click(screen.getByRole('button', { name: /Send message/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/contact', {
        name: 'Rohan Das',
        email: 'rohan@example.com',
        topic: 'Joining as a pro',
        message: 'Interested in onboarding my plumbing team.',
      });
      expect(screen.getByText('Message sent! Our team will get back to you soon.')).toBeInTheDocument();
    });
  });

  test('ContactPage shows real error instead of fake success when API fails', async () => {
    api.post.mockRejectedValue({ response: { data: { message: 'Service temporarily unavailable.' } } });
    const user = userEvent.setup();
    renderWithProviders(<ContactPage />);

    await user.type(screen.getByLabelText('Your name'), 'Test User');
    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Message'), 'Checking failure state handling properly.');
    await user.click(screen.getByRole('button', { name: /Send message/i }));

    await waitFor(() => {
      expect(screen.getByText('Service temporarily unavailable.')).toBeInTheDocument();
    });
  });
});
