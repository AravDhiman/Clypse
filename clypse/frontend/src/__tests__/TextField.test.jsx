import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TextField from '../components/forms/TextField.jsx';

describe('TextField', () => {
  test('associates label, hint, and error alert accessibly', () => {
    const { rerender } = render(
      <TextField
        label="Email"
        name="email"
        value=""
        onChange={() => {}}
        hint="Use your university email."
      />
    );

    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'false');
    expect(screen.getByText('Use your university email.')).toBeInTheDocument();

    rerender(
      <TextField
        label="Email"
        name="email"
        value="bad"
        onChange={() => {}}
        error="Enter a valid email address."
      />
    );

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address.');
  });

  test('toggles password visibility locally', async () => {
    const user = userEvent.setup();
    render(
      <TextField
        label="Password"
        name="password"
        type="password"
        value="secret123"
        onChange={() => {}}
      />
    );

    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(input).toHaveAttribute('type', 'password');
  });
});
