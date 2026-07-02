from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path, re_path
from config.static_views import serve_project_static
from config.views import serve_frontend

PROJECT_ROOT = settings.BASE_DIR.parent

urlpatterns = [
    # Панель сайта: /admin/index.html — не путать с Django Admin ниже
    path('api/', include('lms.urls')),
    path('api/auth/', include('accounts.urls')),
    path('django-admin/', admin.site.urls),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += [
        re_path(r'^css/(?P<path>.*)$', serve_project_static, {'document_root': PROJECT_ROOT / 'css'}),
        re_path(r'^js/(?P<path>.*)$', serve_project_static, {'document_root': PROJECT_ROOT / 'js'}),
        re_path(r'^img/(?P<path>.*)$', serve_project_static, {'document_root': PROJECT_ROOT / 'img'}),
    ]

urlpatterns += [
    re_path(r'^(?P<path>.*)$', serve_frontend),
]
