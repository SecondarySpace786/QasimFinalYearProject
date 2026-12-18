import { Link } from 'react-router-dom'
import { AuthLayout } from '../../components/auth/AuthLayout'
import { LoginForm } from '../../components/auth/LoginForm'

export default function StudentLogin() {
  return (
    <AuthLayout portal="student" title="Applicant sign in" subtitle="Track your application, upload documents and read messages from the admissions office."
      footer={<>New applicant? <Link to="/student/register" className="font-semibold text-brand-2 hover:underline">Create an account</Link></>}>
      <LoginForm portal="student" />
    </AuthLayout>
  )
}
