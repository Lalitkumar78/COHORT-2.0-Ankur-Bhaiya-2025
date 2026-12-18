import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authService } from '../../services';
import './auth.scss';

export default function ResetPassword() {
  const { register, handleSubmit, formState: { isSubmitting } } = useForm();
  const { token } = useParams();
  const navigate = useNavigate();

  const onSubmit = async ({ password }) => {
    try {
      await authService.resetPassword(token, password);
      toast.success('Password reset. Please sign in.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed — link may have expired');
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit(onSubmit)}>
        <h1>Reset password</h1>

        <label>
          New password
          <input type="password" {...register('password', { required: true, minLength: 8 })} />
        </label>

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Resetting…' : 'Reset password'}
        </button>
      </form>
    </div>
  );
}
