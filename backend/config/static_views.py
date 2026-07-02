from pathlib import Path

from django.conf import settings
from django.http import FileResponse
from django.views.static import serve as django_serve


def _no_cache(response):
    if settings.DEBUG:
        response['Cache-Control'] = 'no-cache, no-store, must-revalidate'
        response['Pragma'] = 'no-cache'
        response['Expires'] = '0'
    return response


def serve_project_static(request, path, document_root):
    root = Path(document_root)
    file_path = root / path
    if not file_path.is_file():
        from django.http import Http404
        raise Http404()
    content_types = {
        '.css': 'text/css; charset=utf-8',
        '.js': 'application/javascript; charset=utf-8',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.svg': 'image/svg+xml',
    }
    suffix = file_path.suffix.lower()
    content_type = content_types.get(suffix, 'application/octet-stream')
    return _no_cache(FileResponse(open(file_path, 'rb'), content_type=content_type))
