import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../auth/AuthProvider';
import { getApiError } from '../../api/client';
import { Lock, Mail } from 'lucide-react';
import { AuthField, AuthShell, AuthSubmit, PasswordField } from '../../components/auth/AuthShell';

interface LoginForm {
    email: string;
    password: string;
}

export function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginForm>();

    const onSubmit = async (data: LoginForm) => {
        try {
            await login(data.email, data.password);
            toast.success('Logged in successfully');
            navigate('/');
        } catch (error) {
            const apiError = getApiError(error);
            toast.error(apiError.detail ?? 'Login failed');
        }
    };

    return (
        <AuthShell
            title="Sign in"
            subtitle="Welcome back to Efficio"
            footer={<>Don't have an account?{' '}<Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">Sign up</Link></>}
        >
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <AuthField
                    id="email" label="Email" icon={Mail} type="email" autoComplete="email" placeholder="Enter your email"
                    error={errors.email?.message}
                    {...register('email', { required: 'Email is required' })}
                />
                <PasswordField
                    id="password" label="Password" icon={Lock} autoComplete="current-password" placeholder="Enter your password"
                    error={errors.password?.message}
                    {...register('password', { required: 'Password is required' })}
                />
                <AuthSubmit busy={isSubmitting}>{isSubmitting ? 'Signing in...' : 'Sign in'}</AuthSubmit>
            </form>
        </AuthShell>
    );
}
