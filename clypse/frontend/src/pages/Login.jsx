import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { createValidator, required, isEmail } from '../utils/validators.js';
import TextField from '../components/forms/TextField.jsx';
import FormError from '../components/forms/FormError.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

const validate = createValidator({
  email: [required('Email'), isEmail],
  password: [required('Password')]
});

export default function Login() {
  usePageTitle('Log in');
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const form = useForm({
    initialValues: { email: '', password: '' },
    validate,
    onSubmit: async ({ email, password }) => {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.name.split(' ')[0]}`);
      navigate(redirectTo, { replace: true });
    }
  });

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Welcome back</h1>
        <p className="auth-card__subtitle">Log in to pick up where you left off.</p>

        <form onSubmit={form.handleSubmit} noValidate>
          <FormError message={form.submitError} />
          <TextField label="Email" type="email" autoComplete="email" {...form.getFieldProps('email')} />
          <TextField label="Password" type="password" autoComplete="current-password" {...form.getFieldProps('password')} />
          <button type="submit" className="btn btn--primary btn--block" disabled={form.submitting}>
            {form.submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="auth-card__footer">
          New to Clypse? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
