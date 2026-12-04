from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import Cliente, Usuario


@admin.register(Usuario)
class UsuarioAdmin(UserAdmin):
    fieldsets = (
        (None, {"fields": ("email", "username", "password")}),
        ("Datos personales", {"fields": ("first_name", "last_name", "telefono")}),
        (
            "Permisos",
            {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")},
        ),
        ("Fechas", {"fields": ("last_login", "date_joined")}),
    )
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": (
                    "email",
                    "username",
                    "first_name",
                    "last_name",
                    "telefono",
                    "password1",
                    "password2",
                ),
            },
        ),
    )
    list_display = ["email", "username", "first_name", "last_name", "is_active", "is_staff"]
    list_filter = ["groups", "is_active", "is_staff"]
    search_fields = ["email", "username", "first_name", "last_name"]
    ordering = ["first_name", "last_name"]


@admin.register(Cliente)
class ClienteAdmin(admin.ModelAdmin):
    list_display = ["usuario", "direccion"]
    list_select_related = ["usuario"]
    search_fields = ["usuario__first_name", "usuario__last_name", "usuario__email"]
