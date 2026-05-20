import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { currentUser, userRole } = useAuth();

  if (!currentUser) {
    return <Navigate to="/login" />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
    // Redirect to appropriate dashboard based on user role
    if (userRole === 'admin') {
      return <Navigate to="/admin/dashboard" />;
    } else if (userRole === 'teacher') {
      return <Navigate to="/teacher/dashboard" />;
    } else if (userRole === 'student') {
      return <Navigate to="/student/dashboard" />;
    } else {
      return <Navigate to="/unauthorized" />;
    }
  }

  return children;
};
