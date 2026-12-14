"""
URL configuration for mysite project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path, re_path

from apps.solicitudes.views import croquis_privado


def health(request):
    return JsonResponse({"status": "ok"})


urlpatterns = [
    path('health', health),
    path('admin/', admin.site.urls),
    path('api/', include('apps.usuarios.urls')),
    path('api/', include('apps.catalogo.urls')),
    path('api/', include('apps.solicitudes.urls')),
    path('api/', include('apps.visitas.urls')),
    path('api/', include('apps.cotizaciones.urls')),
    path('api/', include('apps.pedidos.urls')),
    path('api/', include('apps.notificaciones.urls')),
    re_path(r'^media/croquis/', croquis_privado),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
