from django.urls import path

from .views import NotificacionesView

app_name = "notificaciones"

urlpatterns = [path("notificaciones/", NotificacionesView.as_view(), name="notificaciones")]
