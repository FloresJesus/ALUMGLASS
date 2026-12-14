from django.urls import path

from . import views

app_name = "visitas"

urlpatterns = [
    path("visitas/disponibilidad/", views.DisponibilidadView.as_view(), name="disponibilidad"),
    path("visitas/", views.VisitasView.as_view(), name="visitas"),
    path("visitas/<int:pk>/", views.VisitaView.as_view(), name="visita"),
    path("visitas/<int:pk>/confirmar/", views.ConfirmarVisitaView.as_view(), name="confirmar"),
    path("visitas/<int:pk>/reprogramar/", views.ReprogramarVisitaView.as_view(), name="reprogramar"),
    path("visitas/<int:pk>/cancelar/", views.CancelarVisitaView.as_view(), name="cancelar"),
    path("visitas/<int:pk>/medidas/", views.MedidasVisitaView.as_view(), name="medidas"),
    path("administracion/configuracion/visitas/", views.ConfiguracionVisitasView.as_view(), name="configuracion"),
]
