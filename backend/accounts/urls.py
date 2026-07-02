from django.urls import path

from .admin_api import AdminTeacherListCreateView, AdminTeacherToggleView
from .admin_students import (
    AdminStudentEnrollView,
    AdminStudentListView,
    AdminStudentSubscriptionView,
    AdminStudentUnenrollView,
)
from .views import (
    ChangePasswordView,
    LoginView,
    LogoutView,
    MeView,
    PasswordResetConfirmView,
    PasswordResetView,
    ProfileView,
    RegisterView,
)

urlpatterns = [
    path('register/', RegisterView.as_view()),
    path('login/', LoginView.as_view()),
    path('logout/', LogoutView.as_view()),
    path('me/', MeView.as_view()),
    path('profile/', ProfileView.as_view()),
    path('password/change/', ChangePasswordView.as_view()),
    path('password-reset/', PasswordResetView.as_view()),
    path('password-reset/confirm/', PasswordResetConfirmView.as_view()),
    path('admin/students/', AdminStudentListView.as_view()),
    path('admin/students/<int:pk>/enroll/', AdminStudentEnrollView.as_view()),
    path('admin/students/<int:pk>/unenroll/', AdminStudentUnenrollView.as_view()),
    path('admin/students/<int:pk>/subscription/', AdminStudentSubscriptionView.as_view()),
    path('admin/teachers/', AdminTeacherListCreateView.as_view()),
    path('admin/teachers/<int:pk>/toggle/', AdminTeacherToggleView.as_view()),
]
