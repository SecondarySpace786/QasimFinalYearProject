import { Link } from 'react-router-dom'
import { AuthLayout } from '../../components/auth/AuthLayout'
import { LoginForm } from '../../components/auth/LoginForm'

export default function AdminLogin() {
  return (
    <AuthLayout portal="admin" title="Administrator sign in" subtitle="Admissions staff access to applications, AI verification and decisions."
      footer={<>Joining the admissions team? <Link to="/admin/register" className="font-semibold text-brand-2 hover:underline">Request an administrator account</Link></>}>
      <LoginForm portal="admin" />
    </AuthLayout>
  )
}
