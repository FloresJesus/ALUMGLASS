from django.urls import path

from . import views

app_name = "solicitudes"

urlpatterns = [
    path("solicitudes/", views.SolicitudesView.as_view(), name="solicitudes"),
    path("solicitudes/<int:pk>/", views.SolicitudView.as_view(), name="solicitud"),
    path("solicitudes/<int:pk>/croquis/", views.CroquisView.as_view(), name="croquis"),
]
