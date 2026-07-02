from pathlib import Path

from django.conf import settings
from django.http import FileResponse, Http404
from django.views.decorators.http import require_GET

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
HTML_ROOT = PROJECT_ROOT / 'html'


@require_GET
def serve_frontend(request, path=''):
    if not path or path.endswith('/'):
        path = (path + 'index.html') if path else 'index.html'

    if path == 'index.html' or path == '':
        file_path = HTML_ROOT / 'index.html'
    else:
        file_path = HTML_ROOT / path

    if not file_path.is_file():
        for candidate in [
            HTML_ROOT / path,
            HTML_ROOT / 'lk' / path,
            HTML_ROOT / 'auth' / path,
        ]:
            if candidate.is_file():
                file_path = candidate
                break
        else:
            if '/' in path:
                section, rest = path.split('/', 1)
                alt = HTML_ROOT / section / rest
                if alt.is_file():
                    file_path = alt
            elif not path.startswith(('lk/', 'auth/', 'admin/', 'teacher/')):
                for prefix in ('lk/', 'auth/', 'admin/', 'teacher/'):
                    alt = HTML_ROOT / prefix / path
                    if alt.is_file():
                        file_path = alt
                        break

    if not file_path.is_file() or not str(file_path.resolve()).startswith(str(HTML_ROOT.resolve())):
        raise Http404()

    content_type = 'text/html'
    if path.endswith('.css'):
        content_type = 'text/css'
    elif path.endswith('.js'):
        content_type = 'application/javascript'

    response = FileResponse(open(file_path, 'rb'), content_type=content_type)
    if settings.DEBUG and content_type == 'text/html':
        response['Cache-Control'] = 'no-cache, no-store, must-revalidate'
        response['Pragma'] = 'no-cache'
    return response
