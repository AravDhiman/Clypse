import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { createValidator, required, isEmail, minLength, maxLength, matches } from '../utils/validators.js';
import TextField from '../components/forms/TextField.jsx';
import FormError from '../components/forms/FormError.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

const validate = createValidator({
  name: [required('Name'), minLength(2, 'Name'), maxLength(100, 'Name')],
  email: [required('Email'), isEmail],
  password: [required('Password'), minLength(6, 'Password')],
  confirmPassword: [required('Confirmation'), matches('password', 'Passwords do not match.')]
});

export default function Register() {
  usePageTitle('Create account');
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const form = useForm({
    initialValues: { name: '', email: '', password: '', confirmPassword: '' },
    validate,
    onSubmit: async ({ name, email, password }) => {
      const user = await register(name.trim(), email, password);
      showToast(`Welcome to Clypse, ${user.name.split(' ')[0]}`);
      navigate('/', { replace: true });
    }
  });

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Create your account</h1>
        <p className="auth-card__subtitle">Save favorites and build a watchlist that follows you everywhere.</p>

        <form onSubmit={form.handleSubmit} noValidate>
          <FormError message={form.submitError} />
          <TextField label="Name" autoComplete="name" {...form.getFieldProps('name')} />
          <TextField label="Email" type="email" autoComplete="email" {...form.getFieldProps('email')} />
          <TextField label="Password" type="password" autoComplete="new-password" hint="At least 6 characters." {...form.getFieldProps('password')} />
          <TextField label="Confirm password" type="password" autoComplete="new-password" {...form.getFieldProps('confirmPassword')} />
          <button type="submit" className="btn btn--primary btn--block" disabled={form.submitting}>
            {form.submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-card__footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
