from django.urls import path

from . import views

app_name = "usuarios"

urlpatterns = [
    path("auth/csrf/", views.CsrfView.as_view(), name="csrf"),
    path("auth/registro/", views.RegistroView.as_view(), name="registro"),
    path("auth/login/", views.LoginView.as_view(), name="login"),
    path("auth/logout/", views.LogoutView.as_view(), name="logout"),
    path("auth/me/", views.MeView.as_view(), name="me"),
    path("administracion/usuarios/", views.PersonalView.as_view(), name="personal"),
    path("administracion/permisos/", views.PermisosPersonalView.as_view(), name="permisos-personal"),
    path("administracion/usuarios/<int:pk>/", views.AccesoPersonalView.as_view(), name="acceso-personal"),
]
