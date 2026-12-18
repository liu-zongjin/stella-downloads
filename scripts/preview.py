#!/usr/bin/env python3
"""Serve the local website with byte-range support for seeking in video."""
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import os
import re

ROOT = Path(__file__).resolve().parents[1] / 'docs'


class PreviewServer(ThreadingHTTPServer):
    # The page loads many small assets at once; avoid dropping queued requests.
    request_queue_size = 64


class PreviewHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def translate_path(self, path):
        # The viewport picker is local tooling, outside the Pages document root.
        if path.partition('?')[0] == '/mobile-preview.html':
            return str(Path(__file__).with_name('mobile-preview.html'))
        return super().translate_path(path)

    def end_headers(self):
        self.send_header('Accept-Ranges', 'bytes')
        super().end_headers()

    def send_head(self):
        self._remaining = None
        requested = self.headers.get('Range')
        path = Path(self.translate_path(self.path))
        if not requested or not path.is_file():
            return super().send_head()
        match = re.fullmatch(r'bytes=(\d*)-(\d*)', requested.strip())
        size = path.stat().st_size
        if not match or not (match.group(1) or match.group(2)) or size == 0:
            self.send_error(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
            return None
        if match.group(1):
            start = int(match.group(1))
            end = int(match.group(2)) if match.group(2) else size - 1
        else:
            start = max(0, size - int(match.group(2)))
            end = size - 1
        if start >= size or end < start:
            self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
            self.send_header('Content-Range', f'bytes */{size}')
            self.send_header('Content-Length', '0')
            self.end_headers()
            return None
        end = min(end, size - 1)
        try:
            source = path.open('rb')
        except OSError:
            self.send_error(HTTPStatus.NOT_FOUND)
            return None
        source.seek(start)
        self._remaining = end - start + 1
        self.send_response(HTTPStatus.PARTIAL_CONTENT)
        self.send_header('Content-Type', self.guess_type(str(path)))
        self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
        self.send_header('Content-Length', str(self._remaining))
        self.send_header('Last-Modified', self.date_time_string(os.fstat(source.fileno()).st_mtime))
        self.end_headers()
        return source

    def copyfile(self, source, output):
        if self._remaining is None:
            return super().copyfile(source, output)
        while self._remaining:
            data = source.read(min(128 * 1024, self._remaining))
            if not data:
                break
            output.write(data)
            self._remaining -= len(data)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8765)
    args = parser.parse_args()
    server = PreviewServer(('127.0.0.1', args.port), PreviewHandler)
    print(f'本地预览：http://127.0.0.1:{server.server_port}/', flush=True)
    print(f'手机布局：http://127.0.0.1:{server.server_port}/mobile-preview.html', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
