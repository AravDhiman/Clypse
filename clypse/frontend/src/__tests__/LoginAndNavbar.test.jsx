import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Login from '../pages/Login.jsx';
import Register from '../pages/Register.jsx';
import Navbar from '../components/Navbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';

jest.mock('../context/AuthContext.jsx', () => ({
  useAuth: jest.fn()
}));

function renderWithRouter(ui) {
  return render(
    <MemoryRouter>
      <ToastProvider>{ui}</ToastProvider>
    </MemoryRouter>
  );
}

describe('Auth forms and Navbar dropdown', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Login blocks invalid submissions and surfaces validation messages', async () => {
    const user = userEvent.setup();
    const login = jest.fn();
    useAuth.mockReturnValue({ login, isAuthenticated: false, user: null });

    renderWithRouter(<Login />);

    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(screen.getByText('Email is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Email'), 'aanya@clypse.app');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    login.mockResolvedValue({ id: 1, name: 'Aanya Verma', email: 'aanya@clypse.app' });

    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(login).toHaveBeenCalledWith('aanya@clypse.app', 'secret123');
  });

  test('Register validates matching passwords live', async () => {
    const user = userEvent.setup();
    useAuth.mockReturnValue({ register: jest.fn(), isAuthenticated: false, user: null });

    renderWithRouter(<Register />);

    await user.type(screen.getByLabelText('Password'), 'secret123');
    const confirm = screen.getByLabelText('Confirm password');
    await user.type(confirm, 'different');
    await user.tab();

    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();
  });

  test('Navbar account dropdown opens on click and closes on Escape', async () => {
    const user = userEvent.setup();
    useAuth.mockReturnValue({
      isAuthenticated: true,
      user: { name: 'Aanya Verma', email: 'aanya@clypse.app' },
      logout: jest.fn()
    });

    renderWithRouter(<Navbar />);

    const trigger = screen.getByRole('button', { name: 'Account menu' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});
