import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Login } from '../src/pages/Login';
import { Register } from '../src/pages/Register';
import { AuthProvider } from '../src/context/AuthContext';
import { api } from '../src/api/client';

vi.mock('../src/api/client', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client')>('../src/api/client');
  return {
    ...actual,
    api: {
      ...actual.api,
      login: vi.fn(),
      register: vi.fn(),
      me: vi.fn()
    }
  };
});

describe('Auth pages', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('fills demo credentials and logs in via Login form', async () => {
    const user = userEvent.setup();
    vi.mocked(api.login).mockResolvedValue({
      token: 'jwt-token',
      user: { id: 1, name: 'EventHub Admin', email: 'admin@eventhub.com', role: 'admin' }
    });

    render(
      <AuthProvider>
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Login />
        </MemoryRouter>
      </AuthProvider>
    );

    await user.click(screen.getByRole('button', { name: /use admin/i }));
    expect(screen.getByLabelText(/email/i)).toHaveValue('admin@eventhub.com');

    await user.click(screen.getByRole('button', { name: /log in/i }));
    await waitFor(() =>
      expect(api.login).toHaveBeenCalledWith({ email: 'admin@eventhub.com', password: 'Admin@123' })
    );
  });

  it('registers a new user via Register form', async () => {
    const user = userEvent.setup();
    vi.mocked(api.register).mockResolvedValue({
      token: 'jwt-token-2',
      user: { id: 3, name: 'Ada', email: 'ada@example.com', role: 'user' }
    });

    render(
      <AuthProvider>
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Register />
        </MemoryRouter>
      </AuthProvider>
    );

    await user.type(screen.getByLabelText(/name/i), 'Ada');
    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /register/i }));

    await waitFor(() =>
      expect(api.register).toHaveBeenCalledWith({
        name: 'Ada',
        email: 'ada@example.com',
        password: 'secret123'
      })
    );
  });
});
