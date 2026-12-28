import { useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import type { Staff, Student } from './lib/types';
import StudentLogin from './pages/StudentLogin';
import StudentPortal from './pages/StudentPortal';
import AdminLogin from './pages/AdminLogin';
import AdminPortal from './pages/AdminPortal';
import Home from './pages/Home';
import Verify from './pages/Verify';
import { findStudentByRegNumber } from './lib/data';

const STUDENT_KEY = 'dka_student_reg';
const STAFF_KEY = 'dka_staff_session';

export default function App() {
  const [student, setStudent] = useState<Student | null>(null);
  const [staff, setStaff] = useState<Staff | null>(null);
  const [checked, setChecked] = useState(false);
  const location = useLocation();

  useEffect(() => {
    (async () => {
      try {
        const reg = sessionStorage.getItem(STUDENT_KEY);
        if (reg) {
          setStudent(await findStudentByRegNumber(reg));
        }
        const sjson = sessionStorage.getItem(STAFF_KEY);
        if (sjson) setStaff(JSON.parse(sjson) as Staff);
      } catch (err) {
        console.error(err);
      } finally {
        setChecked(true);
      }
    })();
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const logoutStudent = () => {
    sessionStorage.removeItem(STUDENT_KEY);
    setStudent(null);
  };
  const logoutStaff = () => {
    sessionStorage.removeItem(STAFF_KEY);
    setStaff(null);
  };
  const loginStudent = (s: Student) => {
    sessionStorage.setItem(STUDENT_KEY, s.reg_number);
    setStudent(s);
  };
  const loginStaff = (s: Staff) => {
    sessionStorage.setItem(STAFF_KEY, JSON.stringify(s));
    setStaff(s);
  };

  if (!checked) return null;

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/verify" element={<Verify />} />
      <Route
        path="/student"
        element={student ? <StudentPortal student={student} onLogout={logoutStudent} /> : <StudentLogin onLogin={loginStudent} />}
      />
      <Route
        path="/student/portal"
        element={student ? <StudentPortal student={student} onLogout={logoutStudent} /> : <StudentLogin onLogin={loginStudent} />}
      />
      <Route path="/admin" element={<AdminLogin onLogin={loginStaff} />} />
      <Route path="/admin/portal" element={<AdminPortal staff={staff} onLogout={logoutStaff} />} />
    </Routes>
  );
}
