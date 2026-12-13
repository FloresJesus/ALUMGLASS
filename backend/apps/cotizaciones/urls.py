from django.urls import path

from . import views
from .models import Cotizacion

app_name = "cotizaciones"

urlpatterns = [
    path("solicitudes/<int:solicitud_id>/cotizaciones/", views.CotizacionesSolicitudView.as_view(), name="lista"),
    path("cotizaciones/<int:pk>/", views.CotizacionView.as_view(), name="detalle"),
    path("cotizaciones/<int:pk>/aceptar/", views.ResponderCotizacionView.as_view(
        estado=Cotizacion.Estado.ACEPTADA,
    ), name="aceptar"),
    path("cotizaciones/<int:pk>/rechazar/", views.ResponderCotizacionView.as_view(
        estado=Cotizacion.Estado.RECHAZADA,
    ), name="rechazar"),
    path("cotizaciones/<int:pk>/solicitar-cambios/", views.ResponderCotizacionView.as_view(
        estado=Cotizacion.Estado.CAMBIOS_SOLICITADOS,
    ), name="solicitar-cambios"),
    path("cotizaciones/<int:pk>/mensajes/", views.MensajesCotizacionView.as_view(), name="mensajes"),
]
