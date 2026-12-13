from django.contrib import admin

from .models import ConfiguracionVisitas


@admin.register(ConfiguracionVisitas)
class ConfiguracionVisitasAdmin(admin.ModelAdmin):
    fields = ["anticipacion_minima_horas"]
    list_display = ["anticipacion_minima_horas"]

    def has_add_permission(self, request):
        return super().has_add_permission(request) and not ConfiguracionVisitas.objects.exists()
